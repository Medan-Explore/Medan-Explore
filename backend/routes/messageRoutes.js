const express = require("express");
const router = express.Router();
const verifyToken = require("../middleware/verifyToken");
const {
  createMessage,
  getAllMessages,
  deleteMessages,
} = require("../controllers/messageController");

// Publik (form Contact)
router.post("/", createMessage);

// Admin (butuh JWT)
router.get("/", verifyToken, getAllMessages);
router.delete("/", verifyToken, deleteMessages);

module.exports = router;
