const fs = require("fs");
const path = require("path");
const bcrypt = require("bcryptjs");
const pool = require("./config/db");

async function seed() {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    const jsonPath = path.join(__dirname, "../src/data/destinations.json");
    const rawData = JSON.parse(fs.readFileSync(jsonPath, "utf-8"));

    await client.query("TRUNCATE TABLE messages, gallery, destinations, categories, users RESTART IDENTITY CASCADE");

    const hashedPassword = await bcrypt.hash("admin123", 10);
    await client.query("INSERT INTO users (username, password_hash) VALUES ($1, $2)", ["admin", hashedPassword]);

    for (const cat of rawData.categories) {
      await client.query("INSERT INTO categories (id, name) VALUES ($1, $2)", [cat.id, cat.name]);
    }
    await client.query("SELECT setval('categories_id_seq', (SELECT MAX(id) FROM categories))");

    for (const dest of rawData.destinations) {
      await client.query(
        `INSERT INTO destinations (
          id, category_id, sub_category, name, address, description,
          menu_items, content_sources, opening_hours, closing_hours, ticket_price, image, image_source, is_top, created_at
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15)`,
        [
          dest.id,
          dest.category_id,
          dest.sub_category || null,
          dest.name,
          dest.address,
          dest.description,
          dest.menu_items || [],
          dest.content_sources || [],
          dest.opening_hours || null,
          dest.closing_hours || null,
          dest.ticket_price || null,
          dest.image,
          dest.image_source || null,
          Boolean(dest.is_top),
          dest.created_at || new Date(),
        ],
      );
    }
    await client.query("SELECT setval('destinations_id_seq', (SELECT MAX(id) FROM destinations))");

    const sampleGallery = rawData.destinations.slice(0, 10);
    for (const item of sampleGallery) {
      await client.query(
        `INSERT INTO gallery (destination_id, category_id, title, image, image_source, description)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [item.id, item.category_id, item.name, item.image, item.image_source || null, item.description],
      );
    }

    await client.query("COMMIT");
    console.log("Seeding ke Supabase selesai!");
  } catch (err) {
    await client.query("ROLLBACK");
    console.error("Gagal seeding:", err);
  } finally {
    client.release();
    await pool.end();
  }
}

seed();
