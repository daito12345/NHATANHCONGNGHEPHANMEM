const express = require("express");
const router = express.Router();
const path = require("path");
const sqlite3 = require("sqlite3").verbose();

// 1. Kết nối tới file cơ sở dữ liệu SQLite chung của hệ thống
const dbPath = path.join(__dirname, "..", "database.db");
const db = new sqlite3.Database(dbPath, (err) => {
    if (!err) {
        // TỰ ĐỘNG TẠO BẢNG BORROW NẾU CHƯA TỒN TẠI TRONG SQLITE
        db.run(`CREATE TABLE IF NOT EXISTS borrow (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            reader_id INTEGER,
            book_id INTEGER,
            borrow_date TEXT,
            return_deadline TEXT,
            return_date TEXT,
            status TEXT DEFAULT 'borrowed'
        )`);
    }
});

// --- 2. Lấy danh sách lịch sử mượn trả (GET /borrow) ---
router.get("/", (req, res) => {
    // Kết nối bảng borrow với bảng readers (độc giả) và bảng books (sách)
    const sql = `
        SELECT borrow.*, readers.fullname, books.title 
        FROM borrow
        JOIN readers ON borrow.reader_id = readers.id
        JOIN books ON borrow.book_id = books.id
        ORDER BY borrow.borrow_date DESC
    `;
    
    db.all(sql, [], (err, rows) => {
        if (err) {
            console.error("Lỗi lấy lịch sử mượn:", err.message);
            return res.status(500).json({ error: err.message });
        }
        res.status(200).json(rows);
    });
});

// --- 3. Tạo phiếu mượn sách mới (POST /borrow/add) ---
router.post("/add", (req, res) => {
    const { reader_id, book_id, return_deadline } = req.body;

    // Kiểm tra số lượng sách còn lại trong kho SQLite
    db.get("SELECT quantity FROM books WHERE id = ?", [book_id], (err, book) => {
        if (err) return res.status(500).json({ error: err.message });
        if (!book) return res.status(404).send("Sách không tồn tại");
        if (book.quantity <= 0) return res.status(400).send("Sách đã hết trong kho");

        // Sử dụng hàm date('now') của SQLite để lấy ngày hiện tại
        const insertSql = `
            INSERT INTO borrow (reader_id, book_id, borrow_date, return_deadline, status) 
            VALUES (?, ?, date('now'), ?, 'borrowed')
        `;
        
        db.run(insertSql, [reader_id, book_id, return_deadline], function(err) {
            if (err) return res.status(500).json({ error: err.message });

            // Trừ đi 1 cuốn sách trong kho
            db.run("UPDATE books SET quantity = quantity - 1 WHERE id = ?", [book_id], (errUpdate) => {
                if (errUpdate) return res.status(500).json({ error: errUpdate.message });
                res.status(200).send("Tạo phiếu mượn sách thành công");
            });
        });
    });
});

// --- 4. Xử lý trả sách (PUT /borrow/return/:id) ---
router.put("/return/:id", (req, res) => {
    const recordId = req.params.id;

    db.get("SELECT book_id, status FROM borrow WHERE id = ?", [recordId], (err, record) => {
        if (err || !record) return res.status(500).send("Lỗi hoặc không tìm thấy phiếu mượn");
        if (record.status === "returned") return res.status(400).send("Phiếu này đã được xử lý trả từ trước");

        const bookId = record.book_id;

        // Cập nhật trạng thái phiếu mượn thành 'returned' và lưu ngày trả
        const updateRecordSql = `
            UPDATE borrow 
            SET status = 'returned', return_date = date('now') 
            WHERE id = ?
        `;
        
        db.run(updateRecordSql, [recordId], (errUpdateRecord) => {
            if (errUpdateRecord) return res.status(500).json({ error: errUpdateRecord.message });

            // Cộng trả lại 1 cuốn sách vào kho
            db.run("UPDATE books SET quantity = quantity + 1 WHERE id = ?", [bookId], (errUpdateBook) => {
                if (errUpdateBook) return res.status(500).json({ error: errUpdateBook.message });
                res.status(200).send("Xử lý trả sách thành công");
            });
        });
    });
});

module.exports = router;