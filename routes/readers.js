const express = require("express");
const router = express.Router();
const path = require("path");
const sqlite3 = require("sqlite3").verbose();

// Kết nối tới file cơ sở dữ liệu SQLite (Tự động tìm hoặc tạo file database.db ở thư mục gốc)
const dbPath = path.join(__dirname, "..", "database.db");
const db = new sqlite3.Database(dbPath, (err) => {
    if (err) {
        console.error("Lỗi kết nối cơ sở dữ liệu SQLite:", err.message);
    } else {
        // Tự động tạo bảng readers nếu chưa tồn tại trong file SQLite
        db.run(`CREATE TABLE IF NOT EXISTS readers (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            fullname TEXT NOT NULL,
            phone TEXT,
            class_name TEXT
        )`);
    }
});

// 1. Tuyến đường GET /readers để lấy dữ liệu từ SQLite đổ lên bảng HTML
router.get("/", (req, res) => {
    db.all("SELECT * FROM readers", [], (err, rows) => {
        if (err) {
            console.error("Lỗi tải danh sách:", err.message);
            return res.status(500).json({ error: err.message });
        }
        res.status(200).json(rows);
    });
});

// 2. Tuyến đường POST /readers để nhận dữ liệu từ form và lưu vào SQLite
router.post("/", (req, res) => {
    const { fullname, phone, class_name } = req.body;

    if (!fullname || fullname.trim() === "") {
        return res.status(400).json({ success: false, message: "Họ và tên không được để trống" });
    }

    const sql = `INSERT INTO readers (fullname, phone, class_name) VALUES (?, ?, ?)`;
    db.run(sql, [fullname, phone, class_name], function(err) {
        if (err) {
            console.error("Lỗi khi chèn dữ liệu vào SQLite:", err.message);
            return res.status(500).json({ success: false, message: "Lỗi lưu cơ sở dữ liệu" });
        }
        // Trả về tín hiệu thành công gửi cho Frontend
        res.status(200).json({ success: true });
    });
});

module.exports = router;