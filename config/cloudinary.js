import { v2 as cloudinary } from 'cloudinary';
import { CloudinaryStorage } from 'multer-storage-cloudinary';
import dotenv from 'dotenv';
import multer from 'multer';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

dotenv.config();

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const uploadsDir = path.join(__dirname, '..', 'uploads');

if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

const cloudinaryStorage = new CloudinaryStorage({
  cloudinary: cloudinary,
  params: async (req, file) => {
    const isPdf = file.mimetype === 'application/pdf' || file.originalname?.toLowerCase().endsWith('.pdf');
    if (isPdf) {
      const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
      return {
        folder: 'ceragres_catalogs',
        resource_type: 'raw',
        public_id: `catalog-${uniqueSuffix}.pdf`,
      };
    }

    if (file.mimetype.startsWith('video/')) {
      return {
        folder: 'ceragres_products',
        resource_type: 'video',
        allowed_formats: ['mp4', 'mov', 'webm', 'ogg', 'avi', 'mkv'],
      };
    }
    
    return {
      folder: 'ceragres_products',
      allowed_formats: ['jpg', 'png', 'jpeg', 'webp', 'gif', 'avif'],
      transformation: [{ width: 1200, height: 1200, crop: 'limit' }],
    };
  },
});

const upload = multer({ storage: cloudinaryStorage });

export { cloudinary, upload };
