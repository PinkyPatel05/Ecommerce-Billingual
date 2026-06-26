// backend/utils/cloudinary.js
// Cloudinary setup and helper functions for product image management.
//
// Upload flow:
//   1. Frontend sends multipart/form-data with an image file
//   2. multer (middleware) parses the file into req.file (buffer in memory)
//   3. uploadToCloudinary() streams the buffer to Cloudinary
//   4. Returns the secure_url — stored as product.imageUrl in the DB
//
// Folder structure in Cloudinary:
//   linces-ckf/products/  ← all product images live here

import { v2 as cloudinary } from 'cloudinary'
import { Readable } from 'stream'

// Configure once on import — uses .env values
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key:    process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
})

/**
 * Upload an image buffer (from multer memoryStorage) to Cloudinary.
 *
 * @param {Buffer} buffer     - File buffer from req.file.buffer
 * @param {string} [publicId] - Optional public_id to overwrite an existing image
 * @returns {Promise<{ url: string, publicId: string }>}
 */
export function uploadToCloudinary(buffer, publicId = null) {
  return new Promise((resolve, reject) => {
    const options = {
      folder:         'linces-ckf/products',
      resource_type:  'image',
      transformation: [
        // Auto-crop to a consistent 800×1000 product card ratio
        { width: 800, height: 1000, crop: 'fill', gravity: 'auto' },
        // Compress and convert to WebP for smaller file sizes
        { quality: 'auto', fetch_format: 'auto' },
      ],
    }

    // If updating an existing product, overwrite the same public_id
    // so Cloudinary doesn't keep orphaned old images
    if (publicId) {
      options.public_id    = publicId
      options.overwrite    = true
      options.invalidate   = true  // bust the CDN cache immediately
    }

    // Cloudinary's upload_stream expects a Node.js Readable stream
    const uploadStream = cloudinary.uploader.upload_stream(options, (error, result) => {
      if (error) return reject(new Error(error.message))
      resolve({
        url:      result.secure_url,
        publicId: result.public_id,
      })
    })

    // Convert Buffer → Readable stream and pipe into the upload stream
    const readable = new Readable()
    readable.push(buffer)
    readable.push(null)
    readable.pipe(uploadStream)
  })
}

/**
 * Delete an image from Cloudinary by its public_id.
 * Called when a product is deleted or its image is replaced.
 *
 * @param {string} publicId - e.g. "linces-ckf/products/abc123"
 * @returns {Promise<void>}
 */
export async function deleteFromCloudinary(publicId) {
  if (!publicId) return
  try {
    await cloudinary.uploader.destroy(publicId)
  } catch (err) {
    // Log but don't throw — a failed image delete shouldn't break the product operation
    console.warn(`Cloudinary delete failed for ${publicId}:`, err.message)
  }
}

/**
 * Extract the public_id from a Cloudinary secure_url.
 * Used when we only have the URL stored in the DB, not the public_id separately.
 *
 * e.g. "https://res.cloudinary.com/demo/image/upload/v1/linces-ckf/products/abc123.webp"
 *   → "linces-ckf/products/abc123"
 *
 * @param {string} url
 * @returns {string|null}
 */
export function extractPublicId(url) {
  if (!url || !url.includes('cloudinary.com')) return null
  try {
    // Strip version segment (/v1234567890/) and file extension
    const match = url.match(/\/upload\/(?:v\d+\/)?(.+)\.[a-z]+$/i)
    return match ? match[1] : null
  } catch {
    return null
  }
}

export default cloudinary