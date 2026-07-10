import multer from 'multer';
import ApiError from '../utils/ApiError.js';

const storage = multer.memoryStorage();

const fileFilter = (req, file, cb) => {
  // Allow only images
  if (file.mimetype.startsWith('image/')) {
    cb(null, true);
  } else {
    cb(ApiError.badRequest('Only image files are allowed!'), false);
  }
};

export const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB limit
  },
});

export const parseProductFormData = (req, res, next) => {
  if (req.body) {
    // Trim any trailing/leading spaces from form-data keys (e.g. "metadata " -> "metadata")
    const trimmedBody = {};
    for (const [key, value] of Object.entries(req.body)) {
      trimmedBody[key.trim()] = value;
    }
    req.body = trimmedBody;

    if (req.body.price !== undefined && req.body.price !== '') {
      req.body.price = Number(req.body.price);
    }
    if (req.body.priceInPoints !== undefined && req.body.priceInPoints !== '') {
      req.body.priceInPoints = req.body.priceInPoints === 'null' || req.body.priceInPoints === '' ? null : Number(req.body.priceInPoints);
    }
    if (req.body.compareAtPrice !== undefined && req.body.compareAtPrice !== '') {
      req.body.compareAtPrice = req.body.compareAtPrice === 'null' || req.body.compareAtPrice === '' ? null : Number(req.body.compareAtPrice);
    }
    if (req.body.stock !== undefined && req.body.stock !== '') {
      req.body.stock = Number(req.body.stock);
    }
    if (req.body.maxPerUser !== undefined && req.body.maxPerUser !== '') {
      req.body.maxPerUser = req.body.maxPerUser === 'null' || req.body.maxPerUser === '' ? null : Number(req.body.maxPerUser);
    }
    if (req.body.isFeatured !== undefined && req.body.isFeatured !== '') {
      req.body.isFeatured = req.body.isFeatured === 'true' || req.body.isFeatured === true;
    }
    if (req.body.categoryId === 'null' || req.body.categoryId === '') {
      req.body.categoryId = null;
    }
    if (req.body.metadata !== undefined && typeof req.body.metadata === 'string' && req.body.metadata.trim() !== '') {
      try {
        req.body.metadata = JSON.parse(req.body.metadata);
      } catch (err) {
        // Leave as is for validation
      }
    }
  }
  next();
};

export const parseCategoryFormData = (req, res, next) => {
  if (req.body) {
    // Trim any trailing/leading spaces from form-data keys
    const trimmedBody = {};
    for (const [key, value] of Object.entries(req.body)) {
      trimmedBody[key.trim()] = value;
    }
    req.body = trimmedBody;

    if (req.body.sortOrder !== undefined && req.body.sortOrder !== '') {
      req.body.sortOrder = Number(req.body.sortOrder);
    }
  }
  next();
};

