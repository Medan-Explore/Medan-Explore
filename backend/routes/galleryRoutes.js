const express = require("express");
const router = express.Router();
const upload = require("../middleware/upload");
const verifyToken = require("../middleware/verifyToken");
const {
  getAllGallery,
  createGallery,
  updateGallery,
  deleteGallery,
} = require("../controllers/galleryController");

// Publik
router.get("/", getAllGallery);

// Admin CRUD (wajib login JWT, dicek sebelum Multer agar file tidak diunggah oleh tamu)
router.post("/", verifyToken, upload.single("image"), createGallery);
router.put("/:id", verifyToken, upload.single("image"), updateGallery);
router.delete("/:id", verifyToken, deleteGallery);

module.exports = router;