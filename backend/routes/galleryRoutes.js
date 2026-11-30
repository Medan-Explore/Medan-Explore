const express = require("express");
const router = express.Router();
const upload = require("../middleware/upload");
const {
  getAllGallery,
  createGallery,
  updateGallery,
  deleteGallery,
} = require("../controllers/galleryController");

// Publik
router.get("/", getAllGallery);

// Admin CRUD (Nanti sisipkan middleware auth JWT Bimo sebelum upload.single)
router.post("/", upload.single("image"), createGallery);
router.put("/:id", upload.single("image"), updateGallery);
router.delete("/:id", deleteGallery);

module.exports = router;