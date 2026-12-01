const jwt = require("jsonwebtoken");

// Middleware autentikasi JWT: memverifikasi token dari header Authorization
// Format yang diterima: "Authorization: Bearer <token>"
const verifyToken = (req, res, next) => {
  const authHeader = req.headers.authorization || req.headers.Authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res
      .status(401)
      .json({ message: "Akses ditolak. Token tidak ditemukan, silakan login terlebih dahulu" });
  }

  const token = authHeader.split(" ")[1];

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.admin = { id: decoded.id, username: decoded.username };
    next();
  } catch (err) {
    return res
      .status(401)
      .json({ message: "Token tidak valid atau sudah kedaluwarsa, silakan login ulang" });
  }
};

module.exports = verifyToken;
