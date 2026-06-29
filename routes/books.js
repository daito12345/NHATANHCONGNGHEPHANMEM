const express = require("express");
const router = express.Router();
const path = require("path");
const sqlite3 = require("sqlite3").verbose();

// Kết nối tới file cơ sở dữ liệu SQLite chung
const dbPath = path.join(__dirname, "..", "database.db");
const db = new sqlite3.Database(dbPath, (err) => {
    if (!err) {
        // TỰ ĐỘNG TẠO BẢNG BOOKS NẾU CHƯA CÓ
        db.run(`CREATE TABLE IF NOT EXISTS books (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            title TEXT NOT NULL,
            author TEXT,
            category TEXT,
            quantity INTEGER DEFAULT 0
        )`);
    }
});

// 1. API lấy danh sách sách (GET /books)
router.get("/", (req, res) => {
    db.all("SELECT * FROM books", [], (err, rows) => {
        if (err) {
            return res.status(500).json({ error: err.message });
        }
        res.status(200).json(rows);
    });
});

// 2. API thêm sách mới (POST /books)
router.post("/", (req, res) => {
    const { title, author, category, quantity } = req.body;

    if (!title || title.trim() === "") {
        return res.status(400).json({ success: false, message: "Tên sách không được để trống" });
    }

    const sql = `INSERT INTO books (title, author, category, quantity) VALUES (?, ?, ?, ?)`;
    db.run(sql, [title, author, category, quantity || 0], function(err) {
        if (err) {
            return res.status(500).json({ success: false, message: "Lỗi lưu database" });
        }
        res.status(200).json({ success: true });
    });
});

module.exports = router;