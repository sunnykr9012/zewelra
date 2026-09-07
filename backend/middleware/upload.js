const multer = require('multer');
const sharp = require('sharp');
const path = require('path');
const fs = require('fs');

// Store in memory first, then process with sharp
const storage = multer.memoryStorage();

const fileFilter = (req, file, cb) => {
  const allowed = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
  if (allowed.includes(file.mimetype)) cb(null, true);
  else cb(new Error('Only JPEG, PNG, WebP images allowed'), false);
};

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: parseInt(process.env.MAX_FILE_SIZE) || 5242880 },
});

// Process uploaded image: resize + convert to WebP + create tiny blur placeholder
const processImage = async (buffer, outputDir, filename) => {
  const dir = path.join(__dirname, '..', 'uploads', outputDir);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });

  const baseName = filename.replace(/\.[^/.]+$/, '');

  // Full size WebP (max 800px wide, quality 80)
  const fullPath = path.join(dir, `${baseName}.webp`);
  await sharp(buffer)
    .resize(800, 800, { fit: 'inside', withoutEnlargement: true })
    .webp({ quality: 80 })
    .toFile(fullPath);

  // Thumbnail WebP (300px wide, quality 70)
  const thumbPath = path.join(dir, `${baseName}_thumb.webp`);
  await sharp(buffer)
    .resize(300, 300, { fit: 'inside', withoutEnlargement: true })
    .webp({ quality: 70 })
    .toFile(thumbPath);

  // Tiny blur placeholder (20px, base64) for instant loading
  const tinyBuffer = await sharp(buffer)
    .resize(20, 20, { fit: 'inside' })
    .webp({ quality: 20 })
    .toBuffer();
  const blurPlaceholder = `data:image/webp;base64,${tinyBuffer.toString('base64')}`;

  return {
    full: `/uploads/${outputDir}/${baseName}.webp`,
    thumb: `/uploads/${outputDir}/${baseName}_thumb.webp`,
    placeholder: blurPlaceholder,
  };
};

module.exports = { upload, processImage };
