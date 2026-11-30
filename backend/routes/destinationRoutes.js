const express = require("express");
const router = express.Router();
const upload = require("../middleware/upload");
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

// Admin CRUD (Nanti sisipkan middleware auth JWT Bimo sebelum upload.single)
router.post("/", upload.single("image"), createDestination);
router.put("/:id", upload.single("image"), updateDestination);
router.delete("/:id", deleteDestination);

module.exports = router;