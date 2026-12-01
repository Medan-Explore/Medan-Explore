const express = require("express");
const router = express.Router();
const upload = require("../middleware/upload");
const verifyToken = require("../middleware/verifyToken");
const {
  getAllDestinations,
  getDestinationById,
  createDestination,
  updateDestination,
  deleteDestination,
} = require("../controllers/destinationController");

// Publik
router.get("/", getAllDestinations);
router.get("/:id", getDestinationById);

// Admin CRUD (wajib login JWT, dicek sebelum Multer agar file tidak diunggah oleh tamu)
router.post("/", verifyToken, upload.single("image"), createDestination);
router.put("/:id", verifyToken, upload.single("image"), updateDestination);
router.delete("/:id", verifyToken, deleteDestination);

module.exports = router;