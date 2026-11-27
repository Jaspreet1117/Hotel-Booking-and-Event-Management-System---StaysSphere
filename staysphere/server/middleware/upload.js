const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const multer = require('multer');
const AppError = require('../utils/AppError');

const UPLOAD_ROOT = path.join(__dirname, '..', 'uploads');
const PROPERTY_UPLOAD_DIR = path.join(UPLOAD_ROOT, 'properties');

if (!fs.existsSync(PROPERTY_UPLOAD_DIR)) {
  fs.mkdirSync(PROPERTY_UPLOAD_DIR, { recursive: true });
}

const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/avif']);

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, PROPERTY_UPLOAD_DIR);
  },
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase() || '.jpg';
    const uniqueSuffix = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}`;
    cb(null, `property-${uniqueSuffix}${ext}`);
  },
});

const fileFilter = (_req, file, cb) => {
  if (ALLOWED_MIME_TYPES.has(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new AppError('Only JPEG, PNG, WebP, and AVIF images are allowed.', 400), false);
  }
};

const uploadPropertyImages = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5 MB
    files: 5,
  },
});

/**
 * Deletes local uploaded property images safely when a property is removed.
 */
const removeLocalImages = async (imageUrls = []) => {
  for (const url of imageUrls) {
    if (typeof url === 'string' && url.startsWith('/uploads/properties/')) {
      const filename = path.basename(url);
      const fullPath = path.join(PROPERTY_UPLOAD_DIR, filename);
      try {
        await fs.promises.unlink(fullPath);
      } catch (err) {
        if (err.code !== 'ENOENT') {
          console.warn(`Could not delete uploaded file ${fullPath}:`, err.message);
        }
      }
    }
  }
};

module.exports = { uploadPropertyImages, removeLocalImages, UPLOAD_ROOT, PROPERTY_UPLOAD_DIR };
