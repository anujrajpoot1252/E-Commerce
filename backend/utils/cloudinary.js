const fs = require("fs");
const cloudinary = require("cloudinary").v2;

function isCloudinaryConfigured() {
  return Boolean(
    (process.env.CLOUDINARY_CLOUD_NAME || "").trim() &&
      (process.env.CLOUDINARY_API_KEY || "").trim() &&
      (process.env.CLOUDINARY_API_SECRET || "").trim()
  );
}

async function uploadToCloudinary(localFilePath) {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME.trim(),
    api_key: process.env.CLOUDINARY_API_KEY.trim(),
    api_secret: process.env.CLOUDINARY_API_SECRET.trim(),
  });

  try {
    const result = await cloudinary.uploader.upload(localFilePath, {
      folder: "akcollection/products",
      resource_type: "image",
    });
    return result.secure_url;
  } finally {
    if (localFilePath && fs.existsSync(localFilePath)) {
      fs.unlinkSync(localFilePath);
    }
  }
}

module.exports = {
  isCloudinaryConfigured,
  uploadToCloudinary,
};
