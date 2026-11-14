import multer from 'multer';

export default multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: Number(process.env.MAX_FILE_SIZE || 10485760), files: 1 }
});
