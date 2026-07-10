import * as productService from '../services/product.service.js';
import { sendSuccess } from '../utils/response.js';
import asyncHandler from '../utils/asyncHandler.js';
import { uploadImageToCloudinary } from '../services/upload.service.js';

// ─── Category Controllers ────────────────────────────

export const listCategories = asyncHandler(async (req, res) => {
  const categories = await productService.listCategories();
  sendSuccess(res, { data: categories });
});

export const listCategoriesAdmin = asyncHandler(async (req, res) => {
  const result = await productService.listCategories({ ...req.validated.query, admin: true });
  sendSuccess(res, { data: result });
});

export const createCategory = asyncHandler(async (req, res) => {
  if (req.file) {
    const imageUrl = await uploadImageToCloudinary(req.file.buffer, 'categories');
    req.body.imageUrl = imageUrl;
  }
  const category = await productService.createCategory(req.body);
  sendSuccess(res, { statusCode: 201, data: category });
});

export const updateCategory = asyncHandler(async (req, res) => {
  if (req.file) {
    const imageUrl = await uploadImageToCloudinary(req.file.buffer, 'categories');
    req.body.imageUrl = imageUrl;
  }
  const category = await productService.updateCategory(req.params.id, req.body);
  sendSuccess(res, { data: category });
});

// ─── Product Controllers ─────────────────────────────

export const listProducts = asyncHandler(async (req, res) => {
  const result = await productService.listProducts(req.validated.query, false);
  sendSuccess(res, { data: result });
});

export const listProductsAdmin = asyncHandler(async (req, res) => {
  const result = await productService.listProducts(req.validated.query, true);
  sendSuccess(res, { data: result });
});

export const createProduct = asyncHandler(async (req, res) => {
  if (req.file) {
    const imageUrl = await uploadImageToCloudinary(req.file.buffer, 'products');
    req.body.imageUrl = imageUrl;
  }
  const product = await productService.createProduct(req.body);
  sendSuccess(res, { statusCode: 201, data: product });
});

export const updateProduct = asyncHandler(async (req, res) => {
  if (req.file) {
    const imageUrl = await uploadImageToCloudinary(req.file.buffer, 'products');
    req.body.imageUrl = imageUrl;
  }
  const product = await productService.updateProduct(req.params.id, req.body);
  sendSuccess(res, { data: product });
});


export const deleteProduct = asyncHandler(async (req, res) => {
  await productService.deleteProduct(req.params.id);
  sendSuccess(res, { message: 'Product archived successfully.' });
});
