const express = require("express");
const router = express.Router();
const { loginAdmin } = require("../controllers/authController");

// Publik: login admin untuk mendapatkan token JWT
router.post("/login", loginAdmin);

module.exports = router;
