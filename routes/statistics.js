const express = require("express");
const router = express.Router();

// Sử dụng chung API kết nối với server bằng cách gọi global.db đã share từ server.js
// KHÔNG dùng lệnh: const db = new sqlite3.Database(...) ở đây nữa.

router.get("/data", (req, res) => {
    // Nếu chưa có kết nối database toàn cục, báo lỗi ngay
    if (!global.db) {
        return res.status(500).json({ error: "Database chưa được kết nối ở server chính" });
    }

    const qBooks = "SELECT COUNT(*) AS totalBooks FROM books";
    const qReaders = "SELECT COUNT(*) AS totalReaders FROM readers";
    
    // Câu lệnh đếm tối ưu: Đếm tất cả các lượt mượn chưa điền ngày trả (tức là đang mượn)
    const qBorrowed = "SELECT COUNT(*) AS totalBorrowed FROM borrow WHERE status = 'borrowed' OR return_date IS NULL OR return_date = ''";

    const qTopBooks = `
        SELECT books.title, books.author, COUNT(borrow.id) AS borrowCount
        FROM borrow
        JOIN books ON borrow.book_id = books.id
        GROUP BY borrow.book_id
        ORDER BY borrowCount DESC
        LIMIT 5
    `;

    global.db.get(qBooks, [], (err, resBooks) => {
        if (err) return res.status(500).json({ error: err.message });
        
        global.db.get(qReaders, [], (err, resReaders) => {
            if (err) return res.status(500).json({ error: err.message });
            
            global.db.get(qBorrowed, [], (err, resBorrowed) => {
                if (err) return res.status(500).json({ error: err.message });
                
                global.db.all(qTopBooks, [], (err, resTopBooks) => {
                    if (err) return res.status(500).json({ error: err.message });
                    
                    // Trả về dữ liệu đóng gói chuẩn cho Frontend
                    res.json({
                        totalBooks: resBooks ? resBooks.totalBooks : 0,
                        totalReaders: resReaders ? resReaders.totalReaders : 0,
                        totalBorrowed: resBorrowed ? resBorrowed.totalBorrowed : 0,
                        topBooks: resTopBooks || []
                    });
                });
            });
        });
    });
});

module.exports = router;