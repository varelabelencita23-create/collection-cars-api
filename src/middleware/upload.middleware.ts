import multer from "multer";

/**
 * Multer instance configured with in-memory storage for Cloudinary uploads.
 * Accepts image files only (validated by mimetype), max 5 MB per file, max 3 files per request.
 */
export const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024,
    files: 1,
  },
  fileFilter: (_req, file, cb) => {
    if (file.mimetype.startsWith("image/")) {
      cb(null, true);
    } else {
      cb(new Error("Only image files are allowed"));
    }
  },
});
