const pool = require("../config/db");

// POST /api/messages (Publik - form Contact)
const createMessage = async (req, res) => {
  try {
    const { nama, email, destinasi, pesan } = req.body;

    if (!nama || !pesan) {
      return res.status(400).json({ message: "Field nama dan pesan wajib diisi" });
    }

    const result = await pool.query(
      `INSERT INTO messages (nama, email, destinasi, pesan)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [nama, email || null, destinasi || "Umum", pesan]
    );

    res.status(201).json({
      message: "Pesan berhasil dikirim",
      data: result.rows[0],
    });
  } catch (err) {
    res.status(500).json({ message: "Gagal mengirim pesan", error: err.message });
  }
};

// GET /api/messages (Admin) - bisa filter ?search=...
const getAllMessages = async (req, res) => {
  try {
    const { search } = req.query;
    const conditions = [];
    const values = [];

    if (search) {
      values.push(`%${search}%`);
      conditions.push(
        `(nama ILIKE $${values.length} OR email ILIKE $${values.length} OR pesan ILIKE $${values.length})`
      );
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

    const result = await pool.query(
      `SELECT * FROM messages ${whereClause} ORDER BY id DESC`,
      values
    );

    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ message: "Gagal mengambil data pesan", error: err.message });
  }
};

// DELETE /api/messages (Admin)
// ?id=12     -> hapus 1 pesan saja
// tanpa id   -> hapus semua pesan
const deleteMessages = async (req, res) => {
  try {
    const { id } = req.query;

    if (id) {
      const result = await pool.query("DELETE FROM messages WHERE id = $1 RETURNING *", [id]);

      if (result.rows.length === 0) {
        return res.status(404).json({ message: "Pesan tidak ditemukan" });
      }

      return res.json({
        message: "Pesan berhasil dihapus",
        data: result.rows[0],
      });
    }

    const result = await pool.query("DELETE FROM messages");
    res.json({ message: "Semua pesan berhasil dihapus", deleted: result.rowCount });
  } catch (err) {
    res.status(500).json({ message: "Gagal menghapus pesan", error: err.message });
  }
};

module.exports = { createMessage, getAllMessages, deleteMessages };
