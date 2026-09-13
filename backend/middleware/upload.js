const multer = require('multer');
const sharp = require('sharp');
const path = require('path');
const fs = require('fs');
const mongoose = require('mongoose');

const storage = multer.memoryStorage();

const fileFilter = (req, file, cb) => {
  const allowed = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
  if (allowed.includes(file.mimetype)) cb(null, true);
  else cb(new Error('Only JPEG, PNG, WebP images allowed'), false);
};

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: parseInt(process.env.MAX_FILE_SIZE, 10) || 5242880 },
});

const getStorageMode = () => {
  const configured = String(process.env.IMAGE_STORAGE || '').trim().toLowerCase();
  if (configured === 'local' || configured === 'gridfs') return configured;
  return process.env.NODE_ENV === 'production' ? 'gridfs' : 'local';
};

const getBucket = () => {
  if (!mongoose.connection.db) {
    throw new Error('Database is not ready for image storage');
  }
  return new mongoose.mongo.GridFSBucket(mongoose.connection.db, {
    bucketName: 'productImages',
  });
};

const uploadBufferToGridFS = (buffer, filename) => new Promise((resolve, reject) => {
  const bucket = getBucket();
  const stream = bucket.openUploadStream(filename, {
    contentType: 'image/webp',
    metadata: { kind: 'product-image' },
  });
  stream.once('error', reject);
  stream.once('finish', () => resolve(stream.id));
  stream.end(buffer);
});

const processImage = async (buffer, outputDir, filename) => {
  const baseName = filename.replace(/\.[^/.]+$/, '');

  const fullBuffer = await sharp(buffer)
    .resize(800, 800, { fit: 'inside', withoutEnlargement: true })
    .webp({ quality: 80 })
    .toBuffer();

  const thumbBuffer = await sharp(buffer)
    .resize(300, 300, { fit: 'inside', withoutEnlargement: true })
    .webp({ quality: 70 })
    .toBuffer();

  const tinyBuffer = await sharp(buffer)
    .resize(20, 20, { fit: 'inside' })
    .webp({ quality: 20 })
    .toBuffer();

  const blurPlaceholder = `data:image/webp;base64,${tinyBuffer.toString('base64')}`;

  if (getStorageMode() === 'gridfs') {
    const [fullId, thumbId] = await Promise.all([
      uploadBufferToGridFS(fullBuffer, `${baseName}.webp`),
      uploadBufferToGridFS(thumbBuffer, `${baseName}_thumb.webp`),
    ]);

    return {
      full: `/api/media/${fullId}`,
      thumb: `/api/media/${thumbId}`,
      placeholder: blurPlaceholder,
    };
  }

  const dir = path.join(__dirname, '..', 'uploads', outputDir);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  const fullPath = path.join(dir, `${baseName}.webp`);
  const thumbPath = path.join(dir, `${baseName}_thumb.webp`);
  await fs.promises.writeFile(fullPath, fullBuffer);
  await fs.promises.writeFile(thumbPath, thumbBuffer);

  return {
    full: `/uploads/${outputDir}/${baseName}.webp`,
    thumb: `/uploads/${outputDir}/${baseName}_thumb.webp`,
    placeholder: blurPlaceholder,
  };
};

const streamStoredImage = async (req, res) => {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
    return res.status(404).end();
  }

  const id = new mongoose.Types.ObjectId(req.params.id);
  const bucket = getBucket();

  try {
    const files = await bucket.find({ _id: id }).limit(1).toArray();
    if (!files.length) return res.status(404).end();

    res.setHeader('Content-Type', files[0].contentType || 'image/webp');
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');

    const stream = bucket.openDownloadStream(id);
    stream.on('error', () => {
      if (!res.headersSent) res.status(404);
      res.end();
    });
    stream.pipe(res);
  } catch (error) {
    return res.status(404).end();
  }
};

const deleteStoredImage = async (value = '') => {
  const imagePath = String(value || '');

  const gridMatch = imagePath.match(/\/api\/media\/([a-f\d]{24})(?:$|[?#])/i);
  if (gridMatch) {
    try {
      await getBucket().delete(new mongoose.Types.ObjectId(gridMatch[1]));
    } catch (error) {
      if (error?.code !== 26) console.warn('Unable to delete GridFS image:', error.message);
    }
    return;
  }

  if (imagePath.startsWith('/uploads/')) {
    const localPath = path.join(__dirname, '..', imagePath.replace(/^\/+/, ''));
    try {
      await fs.promises.unlink(localPath);
    } catch (error) {
      if (error.code !== 'ENOENT') console.warn('Unable to delete local image:', error.message);
    }
  }
};

module.exports = {
  upload,
  processImage,
  streamStoredImage,
  deleteStoredImage,
  getStorageMode,
};
