// backend/middleware/upload.js
// Multer config for product image uploads.
// Handles one main image + up to 20 per-color images in a single request.
// All files go to memoryStorage — streamed directly to Cloudinary, no disk writes.

import multer from 'multer'

const ALLOWED = ['image/jpeg','image/jpg','image/png','image/webp']
const MAX_SIZE = 5 * 1024 * 1024  // 5 MB

const storage    = multer.memoryStorage()
const fileFilter = (_req, file, cb) =>
  ALLOWED.includes(file.mimetype) ? cb(null, true) : cb(new Error('Only JPEG, PNG and WebP images are allowed.'), false)

const upload = multer({ storage, fileFilter, limits: { fileSize: MAX_SIZE } })

// Accepts: image (main) + colorImage_0 … colorImage_19 (per-color)
const colorImageFields = Array.from({ length: 20 }, (_, i) => ({ name: `colorImage_${i}`, maxCount: 1 }))

const uploadFields = upload.fields([
  { name: 'image', maxCount: 1 },
  ...colorImageFields,
])

export function handleUpload(req, res) {
  return new Promise((resolve, reject) => {
    uploadFields(req, res, (err) => {
      if (err instanceof multer.MulterError) {
        err.code === 'LIMIT_FILE_SIZE'
          ? reject(new Error('File too large. Maximum size is 5 MB.'))
          : reject(new Error(err.message))
      } else if (err) {
        reject(err)
      } else {
        resolve()
      }
    })
  })
}