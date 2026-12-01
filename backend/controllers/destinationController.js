const fs = require("fs");
const path = require("path");
const pool = require("../config/db");

// Helper untuk menghapus file lokal jika path berasal dari /uploads/
const deleteLocalImage = (imagePath) => {
  if (!imagePath || !imagePath.startsWith("/uploads/")) return;
  const fullPath = path.join(__dirname, "..", imagePath);
  if (fs.existsSync(fullPath)) {
    fs.unlink(fullPath, (err) => {
      if (err) console.error("Gagal menghapus file lama:", err.message);
    });
  }
};

const parseTextList = (value) => {
  const items = Array.isArray(value) ? value : String(value || "").split(/\r?\n/);
  return items.map((item) => String(item).trim()).filter(Boolean);
};

// GET /api/destinations (Bisa filter ?category_id=..., ?is_top=true, ?search=...)
const getAllDestinations = async (req, res) => {
  try {
    const { category_id, is_top, search } = req.query;
    const conditions = [];
    const values = [];

    if (category_id) {
      values.push(category_id);
      conditions.push(`d.category_id = $${values.length}`);
    }

    if (is_top !== undefined) {
      values.push(is_top === "true");
      conditions.push(`d.is_top = $${values.length}`);
    }

    if (search) {
      values.push(`%${search}%`);
      conditions.push(`(d.name ILIKE $${values.length} OR d.address ILIKE $${values.length})`);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

    const query = `
      SELECT d.*, c.name AS category_name
      FROM destinations d
      JOIN categories c ON d.category_id = c.id
      ${whereClause}
      ORDER BY d.id ASC
    `;

    const result = await pool.query(query, values);
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ message: "Gagal mengambil data destinasi", error: err.message });
  }
};

// GET /api/destinations/:id
const getDestinationById = async (req, res) => {
  try {
    const { id } = req.params;
    const result = await pool.query(
      `SELECT d.*, c.name AS category_name
       FROM destinations d
       JOIN categories c ON d.category_id = c.id
       WHERE d.id = $1`,
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: "Destinasi tidak ditemukan" });
    }

    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ message: "Gagal mengambil detail destinasi", error: err.message });
  }
};

// POST /api/destinations
const createDestination = async (req, res) => {
  try {
    const {
      category_id,
      sub_category,
      name,
      address,
      description,
      menu_items,
      content_sources,
      opening_hours,
      closing_hours,
      ticket_price,
      image_source,
      is_top,
    } = req.body;

    // Bisa pakai file upload dari Multer atau URL gambar string
    const image = req.file ? `/uploads/${req.file.filename}` : req.body.image;

    if (!category_id || !name || !address || !description || !image) {
      if (req.file) deleteLocalImage(`/uploads/${req.file.filename}`);
      return res.status(400).json({
        message: "Field category_id, name, address, description, dan image wajib diisi",
      });
    }

    const isTopBool = is_top === true || is_top === "true";

    const result = await pool.query(
      `INSERT INTO destinations 
        (category_id, sub_category, name, address, description, menu_items, content_sources, opening_hours, closing_hours, ticket_price, image, image_source, is_top)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
       RETURNING *`,
      [
        category_id,
        sub_category || null,
        name,
        address,
        description,
        parseTextList(menu_items),
        parseTextList(content_sources),
        opening_hours || null,
        closing_hours || null,
        ticket_price || null,
        image,
        image_source || null,
        isTopBool,
      ]
    );

    res.status(201).json({
      message: "Destinasi berhasil ditambahkan",
      data: result.rows[0],
    });
  } catch (err) {
    if (req.file) deleteLocalImage(`/uploads/${req.file.filename}`);
    res.status(500).json({ message: "Gagal menambahkan destinasi", error: err.message });
  }
};

// PUT /api/destinations/:id
const updateDestination = async (req, res) => {
  try {
    const { id } = req.params;

    const existing = await pool.query("SELECT * FROM destinations WHERE id = $1", [id]);
    if (existing.rows.length === 0) {
      if (req.file) deleteLocalImage(`/uploads/${req.file.filename}`);
      return res.status(404).json({ message: "Destinasi tidak ditemukan" });
    }

    const oldData = existing.rows[0];
    const {
      category_id,
      sub_category,
      name,
      address,
      description,
      menu_items,
      content_sources,
      opening_hours,
      closing_hours,
      ticket_price,
      image_source,
      is_top,
    } = req.body;

    let newImage = oldData.image;
    if (req.file) {
      newImage = `/uploads/${req.file.filename}`;
    } else if (req.body.image) {
      newImage = req.body.image;
    }

    const isTopBool =
      is_top !== undefined ? is_top === true || is_top === "true" : oldData.is_top;

    const result = await pool.query(
      `UPDATE destinations SET
        category_id = $1,
        sub_category = $2,
        name = $3,
        address = $4,
        description = $5,
        menu_items = $6,
        content_sources = $7,
        opening_hours = $8,
        closing_hours = $9,
        ticket_price = $10,
        image = $11,
        image_source = $12,
        is_top = $13
       WHERE id = $14
       RETURNING *`,
      [
        category_id ?? oldData.category_id,
        sub_category !== undefined ? sub_category : oldData.sub_category,
        name ?? oldData.name,
        address ?? oldData.address,
        description ?? oldData.description,
        menu_items !== undefined ? parseTextList(menu_items) : oldData.menu_items || [],
        content_sources !== undefined
          ? parseTextList(content_sources)
          : oldData.content_sources || [],
        opening_hours !== undefined ? opening_hours : oldData.opening_hours,
        closing_hours !== undefined ? closing_hours : oldData.closing_hours,
        ticket_price !== undefined ? ticket_price : oldData.ticket_price,
        newImage,
        image_source !== undefined ? image_source : oldData.image_source,
        isTopBool,
        id,
      ]
    );

    // Hapus file gambar lama jika diganti dengan upload baru
    if (req.file && oldData.image !== newImage) {
      deleteLocalImage(oldData.image);
    }

    res.json({
      message: "Destinasi berhasil diperbarui",
      data: result.rows[0],
    });
  } catch (err) {
    if (req.file) deleteLocalImage(`/uploads/${req.file.filename}`);
    res.status(500).json({ message: "Gagal memperbarui destinasi", error: err.message });
  }
};

// DELETE /api/destinations/:id
const deleteDestination = async (req, res) => {
  try {
    const { id } = req.params;
    const result = await pool.query(
      "DELETE FROM destinations WHERE id = $1 RETURNING *",
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: "Destinasi tidak ditemukan" });
    }

    deleteLocalImage(result.rows[0].image);

    res.json({ message: "Destinasi berhasil dihapus", data: result.rows[0] });
  } catch (err) {
    res.status(500).json({ message: "Gagal menghapus destinasi", error: err.message });
  }
};

module.exports = {
  getAllDestinations,
  getDestinationById,
  createDestination,
  updateDestination,
  deleteDestination,
};