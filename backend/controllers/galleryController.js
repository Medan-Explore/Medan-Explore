const fs = require("fs");
const path = require("path");
const pool = require("../config/db");

const deleteLocalImage = (imagePath) => {
  if (!imagePath || !imagePath.startsWith("/uploads/")) return;
  const fullPath = path.join(__dirname, "..", imagePath);
  if (fs.existsSync(fullPath)) {
    fs.unlink(fullPath, (err) => {
      if (err) console.error("Gagal menghapus file galeri:", err.message);
    });
  }
};

// GET /api/gallery (Bisa filter ?category_id=... atau ?destination_id=...)
const getAllGallery = async (req, res) => {
  try {
    const { category_id, destination_id } = req.query;
    const conditions = [];
    const values = [];

    if (category_id) {
      values.push(category_id);
      conditions.push(`g.category_id = $${values.length}`);
    }

    if (destination_id) {
      values.push(destination_id);
      conditions.push(`g.destination_id = $${values.length}`);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

    const query = `
      SELECT g.*, c.name AS category_name, d.name AS destination_name
      FROM gallery g
      JOIN categories c ON g.category_id = c.id
      LEFT JOIN destinations d ON g.destination_id = d.id
      ${whereClause}
      ORDER BY g.id DESC
    `;

    const result = await pool.query(query, values);
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ message: "Gagal mengambil data galeri", error: err.message });
  }
};

// POST /api/gallery
const createGallery = async (req, res) => {
  try {
    const { destination_id, category_id, title, image_source, description } = req.body;
    const image = req.file ? `/uploads/${req.file.filename}` : req.body.image;

    if (!category_id || !title || !image) {
      if (req.file) deleteLocalImage(`/uploads/${req.file.filename}`);
      return res.status(400).json({
        message: "Field category_id, title, dan image wajib diisi",
      });
    }

    const result = await pool.query(
      `INSERT INTO gallery (destination_id, category_id, title, image, image_source, description)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [
        destination_id || null,
        category_id,
        title,
        image,
        image_source || null,
        description || null,
      ]
    );

    res.status(201).json({
      message: "Foto galeri berhasil ditambahkan",
      data: result.rows[0],
    });
  } catch (err) {
    if (req.file) deleteLocalImage(`/uploads/${req.file.filename}`);
    res.status(500).json({ message: "Gagal menambahkan foto galeri", error: err.message });
  }
};

// PUT /api/gallery/:id
const updateGallery = async (req, res) => {
  try {
    const { id } = req.params;
    const existing = await pool.query("SELECT * FROM gallery WHERE id = $1", [id]);

    if (existing.rows.length === 0) {
      if (req.file) deleteLocalImage(`/uploads/${req.file.filename}`);
      return res.status(404).json({ message: "Item galeri tidak ditemukan" });
    }

    const oldData = existing.rows[0];
    const { destination_id, category_id, title, image_source, description } = req.body;

    let newImage = oldData.image;
    if (req.file) {
      newImage = `/uploads/${req.file.filename}`;
    } else if (req.body.image) {
      newImage = req.body.image;
    }

    const result = await pool.query(
      `UPDATE gallery SET
        destination_id = $1,
        category_id = $2,
        title = $3,
        image = $4,
        image_source = $5,
        description = $6
       WHERE id = $7
       RETURNING *`,
      [
        destination_id !== undefined ? destination_id || null : oldData.destination_id,
        category_id ?? oldData.category_id,
        title ?? oldData.title,
        newImage,
        image_source !== undefined ? image_source : oldData.image_source,
        description !== undefined ? description : oldData.description,
        id,
      ]
    );

    if (req.file && oldData.image !== newImage) {
      deleteLocalImage(oldData.image);
    }

    res.json({
      message: "Item galeri berhasil diperbarui",
      data: result.rows[0],
    });
  } catch (err) {
    if (req.file) deleteLocalImage(`/uploads/${req.file.filename}`);
    res.status(500).json({ message: "Gagal memperbarui item galeri", error: err.message });
  }
};

// DELETE /api/gallery/:id
const deleteGallery = async (req, res) => {
  try {
    const { id } = req.params;
    const result = await pool.query(
      "DELETE FROM gallery WHERE id = $1 RETURNING *",
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: "Item galeri tidak ditemukan" });
    }

    deleteLocalImage(result.rows[0].image);

    res.json({ message: "Foto galeri berhasil dihapus", data: result.rows[0] });
  } catch (err) {
    res.status(500).json({ message: "Gagal menghapus foto galeri", error: err.message });
  }
};

module.exports = {
  getAllGallery,
  createGallery,
  updateGallery,
  deleteGallery,
};