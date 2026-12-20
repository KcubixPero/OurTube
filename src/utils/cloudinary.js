import { v2 as cloudinary } from "cloudinary";
import fs from "fs";

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

const uploadOnCloudinary = async (localFilePath) => {
  try {
    if (!localFilePath) {
      throw new Error("Local file path is required for Cloudinary upload.");
    }

    //upload the file to Cloudinary
    const response = await cloudinary.uploader.upload(localFilePath, {
      resource_type: "auto",
    });

    //file has been uploaded to Cloudinary
    // console.log("File uploaded to Cloudinary successfully:", response.url);

    fs.unlinkSync(localFilePath); //delete the locally saved temp file after successful upload operation
    return response;
  } catch (error) {
    fs.unlinkSync(localFilePath); //delete the locally saved temp file after upload operation got failed

    console.error("Error uploading to Cloudinary:", error);
    return null;
  }
};

const deleteFromCloudinary = async (publicId) => {
    if (!publicId) return null;

    return await cloudinary.uploader.destroy(publicId);
};

export { deleteFromCloudinary };

export { uploadOnCloudinary };
