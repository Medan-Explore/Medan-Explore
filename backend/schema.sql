-- Hapus tabel jika sudah ada (urutan dibalik karena foreign key)
DROP TABLE IF EXISTS messages CASCADE;
DROP TABLE IF EXISTS gallery CASCADE;
DROP TABLE IF EXISTS destinations CASCADE;
DROP TABLE IF EXISTS categories CASCADE;
DROP TABLE IF EXISTS users CASCADE;

-- 1. Tabel Admin Users (untuk autentikasi JWT Bimo & panel admin Dustin)
CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    username VARCHAR(50) UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 2. Tabel Kategori Utama
CREATE TABLE categories (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) UNIQUE NOT NULL
);

-- 3. Tabel Destinasi & Kuliner
-- Kolom diselaraskan persis dengan field di destinations.json & main.js
CREATE TABLE destinations (
    id SERIAL PRIMARY KEY,
    category_id INTEGER NOT NULL REFERENCES categories(id) ON DELETE RESTRICT,
    sub_category VARCHAR(50),
    name VARCHAR(150) NOT NULL,
    address TEXT NOT NULL,
    description TEXT NOT NULL,
    menu_items TEXT[] NOT NULL DEFAULT '{}',
    content_sources TEXT[] NOT NULL DEFAULT '{}',
    opening_hours VARCHAR(50),
    closing_hours VARCHAR(50),
    ticket_price VARCHAR(100),
    image TEXT NOT NULL,
    image_source VARCHAR(150),
    is_top BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 4. Tabel Galeri Foto
-- Menggunakan ON DELETE SET NULL agar foto galeri tidak ikut hilang jika destinasi dihapus
CREATE TABLE gallery (
    id SERIAL PRIMARY KEY,
    destination_id INTEGER REFERENCES destinations(id) ON DELETE SET NULL,
    category_id INTEGER NOT NULL REFERENCES categories(id) ON DELETE RESTRICT,
    title VARCHAR(150) NOT NULL,
    image TEXT NOT NULL,
    image_source VARCHAR(150),
    description TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 5. Tabel Pesan / Pertanyaan Pengunjung (dari contact.html)
CREATE TABLE messages (
    id SERIAL PRIMARY KEY,
    nama VARCHAR(100) NOT NULL,
    email VARCHAR(150),
    destinasi VARCHAR(100) DEFAULT 'Umum',
    pesan TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Index untuk mempercepat pencarian & filter kategori
CREATE INDEX idx_destinations_category ON destinations(category_id);
CREATE INDEX idx_destinations_is_top ON destinations(is_top);
CREATE INDEX idx_gallery_category ON gallery(category_id);  