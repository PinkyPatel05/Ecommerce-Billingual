// backend/controllers/productController.js
// Full CRUD for products.
// Handles: bilingual translations, Cloudinary image upload,
// color variants (each with optional per-color image), sizes array,
// adminRating, auto-translation EN→ES.

import { Product, ProductTranslation, Category, OrderItem } from '../models/index.js'
import { handleUpload }          from '../middleware/upload.js'
import { uploadToCloudinary, deleteFromCloudinary, extractPublicId } from '../utils/cloudinary.js'
import { autoTranslateProduct }  from '../utils/translate.js'

// ── Build API response object ─────────────────────────────────────────────────
function formatProduct(product) {
  const en = product.translations?.find(t => t.language === 'en')
  const es = product.translations?.find(t => t.language === 'es')
  return {
    id:            product.id,
    categoryId:    product.categoryId,
    category:      product.category
      ? { id: product.category.id, name: product.category.name, nameEs: product.category.nameEs }
      : null,
    price:         product.price,
    priceUsd:      Number(product.price).toFixed(2),
    stock:         product.stock,
    imageUrl:      product.imageUrl,
    colors:        product.colors  || [],   // [{name,nameEs,hex,imageUrl?}]
    sizes:         product.sizes   || [],   // ['XS','S','M','L','XL']
    adminRating:   product.adminRating != null ? Number(product.adminRating) : null,
    tag:           product.tag,
    isActive:      product.isActive,
    name:          en?.name        ?? '',
    description:   en?.description ?? '',
    nameEs:        es?.name        ?? '',
    descriptionEs: es?.description ?? '',
    createdAt:     product.createdAt,
    updatedAt:     product.updatedAt,
  }
}

const PRODUCT_INCLUDE = [
  { model: ProductTranslation, as: 'translations' },
  { model: Category,           as: 'category', attributes: ['id','name','nameEs'] },
]

// ── Parse colors + sizes from FormData ────────────────────────────────────────
// FormData sends JSON strings; parse safely with fallback to empty array.
function parseJSON(str, fallback = []) {
  try { return str ? JSON.parse(str) : fallback }
  catch { return fallback }
}

// ── Upload per-color images from req.files ────────────────────────────────────
// Multer fields: image (main), colorImage_0, colorImage_1, ...
async function uploadColorImages(colors, files, existingColors = []) {
  return Promise.all(colors.map(async (color, i) => {
    const fileField = `colorImage_${i}`
    const file = files?.[fileField]?.[0]

    if (file) {
      // New image uploaded for this color
      const existing = existingColors.find(c => c.name === color.name)
      const oldId    = existing?.imageUrl ? extractPublicId(existing.imageUrl) : null
      const uploaded = await uploadToCloudinary(file.buffer, oldId)
      return { ...color, imageUrl: uploaded.url }
    }

    // No new file — keep existing imageUrl if color name matches
    const existing = existingColors.find(c => c.name === color.name)
    return { ...color, imageUrl: color.imageUrl || existing?.imageUrl || null }
  }))
}

// ── GET /api/products ─────────────────────────────────────────────────────────
export async function getProducts(req, res, next) {
  try {
    const showAll = req.query.all === 'true' && req.user?.role === 'admin'
    const where   = showAll ? {} : { isActive: true }
    if (req.query.categoryId) where.categoryId = req.query.categoryId

    const products = await Product.findAll({
      where,
      include: PRODUCT_INCLUDE,
      order:   [['created_at', 'DESC']],
    })
    return res.json({ data: products.map(formatProduct) })
  } catch (err) { next(err) }
}

// ── GET /api/products/categories ─────────────────────────────────────────────
export async function getCategories(req, res, next) {
  try {
    const categories = await Category.findAll({ order: [['name','ASC']] })
    return res.json({ data: categories })
  } catch (err) { next(err) }
}

// ── POST /api/products/translate-preview ─────────────────────────────────────
export async function translatePreview(req, res, next) {
  try {
    const { name, description } = req.body
    if (!name && !description)
      return res.status(400).json({ message: 'name or description is required.' })
    const translated = await autoTranslateProduct({ name: name || '', description: description || '' })
    return res.json({ nameEs: translated.nameEs, descriptionEs: translated.descriptionEs })
  } catch (err) { next(err) }
}

// ── GET /api/products/:id ─────────────────────────────────────────────────────
export async function getProductById(req, res, next) {
  try {
    const product = await Product.findByPk(req.params.id, { include: PRODUCT_INCLUDE })
    if (!product) return res.status(404).json({ message: 'Product not found.' })
    return res.json({ data: formatProduct(product) })
  } catch (err) { next(err) }
}

// ── POST /api/products ────────────────────────────────────────────────────────
// multipart/form-data fields:
//   name, description, nameEs?, descriptionEs?
//   price, stock, categoryId, tag?, isActive?
//   adminRating?
//   colors    — JSON string: [{name,nameEs,hex,imageUrl?}, ...]
//   sizes     — JSON string: ['XS','S','M','L','XL']
//   image     — main product image file
//   colorImage_0, colorImage_1, ... — per-color image files
export async function createProduct(req, res, next) {
  try {
    // multer.fields() handles multiple named files
    await handleUpload(req, res)

    const { name, description, nameEs: rawNameEs, descriptionEs: rawDescEs,
            price, stock, categoryId, tag = '', isActive, adminRating } = req.body

    if (!name?.trim())        return res.status(400).json({ message: 'Product name (EN) is required.' })
    if (!description?.trim()) return res.status(400).json({ message: 'Description (EN) is required.' })
    if (!price || isNaN(price) || Number(price) <= 0)
      return res.status(400).json({ message: 'Valid price is required.' })
    if (!categoryId)
      return res.status(400).json({ message: 'Category is required.' })

    // Spanish — auto-translate if not provided
    let nameEs        = rawNameEs?.trim()  || ''
    let descriptionEs = rawDescEs?.trim()  || ''
    if (!nameEs || !descriptionEs) {
      const t = await autoTranslateProduct({ name, description })
      if (!nameEs)        nameEs        = t.nameEs
      if (!descriptionEs) descriptionEs = t.descriptionEs
    }

    // Main image
    let imageUrl = null
    const mainFile = req.files?.image?.[0] || req.file
    if (mainFile) {
      const up = await uploadToCloudinary(mainFile.buffer)
      imageUrl = up.url
    }

    // Colors — parse JSON, then upload any per-color images
    const rawColors = parseJSON(req.body.colors, [])
    const colors    = await uploadColorImages(rawColors, req.files)

    // Sizes
    const sizes = parseJSON(req.body.sizes, [])

    // Create product
    const product = await Product.create({
      categoryId:  Number(categoryId),
      price:       Number(price),
      stock:       Number(stock ?? 0),
      imageUrl,
      colors,
      sizes,
      adminRating: adminRating ? Number(adminRating) : null,
      tag:         tag || '',
      isActive:    isActive !== 'false' && isActive !== false,
      createdBy:   req.user.id,
    })

    await ProductTranslation.bulkCreate([
      { productId: product.id, language: 'en', name: name.trim(),  description: description.trim() },
      { productId: product.id, language: 'es', name: nameEs,       description: descriptionEs },
    ])

    const fresh = await Product.findByPk(product.id, { include: PRODUCT_INCLUDE })
    return res.status(201).json({ message: 'Product created successfully.', data: formatProduct(fresh) })
  } catch (err) { next(err) }
}

// ── PUT /api/products/:id ─────────────────────────────────────────────────────
export async function updateProduct(req, res, next) {
  try {
    await handleUpload(req, res)

    const product = await Product.findByPk(req.params.id, { include: PRODUCT_INCLUDE })
    if (!product) return res.status(404).json({ message: 'Product not found.' })

    const { name, description, nameEs: rawNameEs, descriptionEs: rawDescEs,
            price, stock, categoryId, tag = '', isActive, adminRating } = req.body

    if (!name?.trim())        return res.status(400).json({ message: 'Product name (EN) is required.' })
    if (!description?.trim()) return res.status(400).json({ message: 'Description (EN) is required.' })
    if (!price || isNaN(price) || Number(price) <= 0)
      return res.status(400).json({ message: 'Valid price is required.' })
    if (!categoryId) return res.status(400).json({ message: 'Category is required.' })

    let nameEs        = rawNameEs?.trim()  || ''
    let descriptionEs = rawDescEs?.trim()  || ''
    if (!nameEs || !descriptionEs) {
      const t = await autoTranslateProduct({ name, description })
      if (!nameEs)        nameEs        = t.nameEs
      if (!descriptionEs) descriptionEs = t.descriptionEs
    }

    // Main image — replace if new file uploaded
    let imageUrl = product.imageUrl
    const mainFile = req.files?.image?.[0] || req.file
    if (mainFile) {
      const oldId = extractPublicId(product.imageUrl)
      const up    = await uploadToCloudinary(mainFile.buffer, oldId)
      imageUrl = up.url
    }

    // Colors with per-color image uploads
    const rawColors = parseJSON(req.body.colors, product.colors || [])
    const colors    = await uploadColorImages(rawColors, req.files, product.colors || [])

    const sizes = parseJSON(req.body.sizes, product.sizes || [])

    await product.update({
      categoryId:  Number(categoryId),
      price:       Number(price),
      stock:       Number(stock ?? 0),
      imageUrl,
      colors,
      sizes,
      adminRating: adminRating !== undefined && adminRating !== '' ? Number(adminRating) : product.adminRating,
      tag:         tag || '',
      isActive:    isActive !== 'false' && isActive !== false,
    })

    await ProductTranslation.upsert({ productId: product.id, language: 'en', name: name.trim(),  description: description.trim() })
    await ProductTranslation.upsert({ productId: product.id, language: 'es', name: nameEs,       description: descriptionEs })

    const fresh = await Product.findByPk(product.id, { include: PRODUCT_INCLUDE })
    return res.json({ message: 'Product updated successfully.', data: formatProduct(fresh) })
  } catch (err) { next(err) }
}

// ── DELETE /api/products/:id ──────────────────────────────────────────────────
export async function deleteProduct(req, res, next) {
  try {
    const product = await Product.findByPk(req.params.id)
    if (!product) return res.status(404).json({ message: 'Product not found.' })
 
    const wantsHard = req.query.hard === 'true'
 
    if (wantsHard) {
      // Check for linked order history (FK constraint: order_items → products)
      const orderCount = await OrderItem.count({ where: { productId: product.id } })
 
      if (orderCount > 0) {
        // Cannot hard-delete — it would break order history.
        // Fall back to soft-delete and explain clearly.
        await product.update({ isActive: false })
        return res.json({
          message: `This product appears in ${orderCount} order(s) and cannot be permanently deleted — it has been deactivated instead. Order history is preserved.`,
          softDeleted: true,
          data: { id: product.id, isActive: false },
        })
      }
 
      // Safe to hard-delete — no order history referencing this product
      const toDelete = [product.imageUrl, ...(product.colors || []).map(c => c.imageUrl)].filter(Boolean)
      await Promise.all(toDelete.map(url => deleteFromCloudinary(extractPublicId(url))))
      await Review.destroy({ where: { productId: product.id } })
      await ProductTranslation.destroy({ where: { productId: product.id } })
      await product.destroy()
      return res.json({ message: 'Product permanently deleted.', hardDeleted: true })
    }
 
    // Soft delete (deactivate only)
    await product.update({ isActive: false })
    return res.json({ message: 'Product deactivated successfully.', softDeleted: true })
  } catch (err) { next(err) }
}