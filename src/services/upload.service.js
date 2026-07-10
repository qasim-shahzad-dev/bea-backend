import cloudinary from '../config/cloudinary.js';

/**
 * Upload an image file buffer directly to Cloudinary.
 * @param {Buffer} fileBuffer - The file buffer from multer.
 * @param {string} folder - The Cloudinary folder to save the image in.
 * @returns {Promise<string>} The secure URL of the uploaded image.
 */
export const uploadImageToCloudinary = (fileBuffer, folder = 'products') => {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: 'image',
      },
      (error, result) => {
        if (error) {
          console.error('[Cloudinary Config Verification]', {
            cloud_name: cloudinary.config().cloud_name,
            api_key: cloudinary.config().api_key,
          });
          console.error('[Cloudinary Upload Error Details]', error);
          reject(error);
        } else {
          resolve(result.secure_url);
        }
      }
    );
    stream.end(fileBuffer);
  });
};
