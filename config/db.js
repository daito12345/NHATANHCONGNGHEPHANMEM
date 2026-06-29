const sqlite3 = require("sqlite3").verbose();
const path = require("path");

// Tạo file database ngay trong thư mục dự án
const dbPath = path.resolve(__dirname, "../database/library.db");
const db = new sqlite3.Database(dbPath, (err) => {
    if (err) {
        console.error("Lỗi kết nối SQLite:", err.message);
    } else {
        console.log("SQLite Connected (Database file created successfully)");
    }
});

// Khởi tạo cấu trúc các bảng tự động
db.serialize(() => {
    // 1. Bảng users
    db.run(`
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            username TEXT UNIQUE NOT NULL,
            password TEXT NOT NULL,
            fullname TEXT NOT NULL,
            role TEXT CHECK(role IN ('admin', 'staff', 'reader')) DEFAULT 'reader',
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    `);

    // 2. Bảng books
    db.run(`
        CREATE TABLE IF NOT EXISTS books (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            title TEXT NOT NULL,
            author TEXT NOT NULL,
            category TEXT,
            quantity INTEGER DEFAULT 0
        )
    `);

    // 3. Bảng readers
    db.run(`
        CREATE TABLE IF NOT EXISTS readers (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            fullname TEXT NOT NULL,
            phone TEXT,
            class_name TEXT
        )
    `);

    // 4. Bảng borrows
    db.run(`
        CREATE TABLE IF NOT EXISTS borrows (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            reader_id INTEGER NOT NULL,
            book_id INTEGER NOT NULL,
            borrow_date TEXT NOT NULL,
            due_date TEXT NOT NULL,
            return_date TEXT,
            FOREIGN KEY (reader_id) REFERENCES readers(id) ON DELETE CASCADE,
            FOREIGN KEY (book_id) REFERENCES books(id) ON DELETE CASCADE
        )
    `);

    // --- TỰ ĐỘNG KIỂM TRA VÀ BƠM DỮ LIỆU MẪU ĐỘC LẬP ---

    // Kiểm tra và thêm Users mẫu
    db.get("SELECT COUNT(*) AS count FROM users", (err, row) => {
        if (!err && row.count === 0) {
            db.run("INSERT INTO users (username, password, fullname, role) VALUES ('admin', '$2b$10$X7E7/v5K.d0N8L4D8bM2fux7.QG9yO3Yk7wO8DDea.D3k5W96wOWG', 'Nguyễn Văn Admin', 'admin')");
            db.run("INSERT INTO users (username, password, fullname, role) VALUES ('staff1', '$2b$10$X7E7/v5K.d0N8L4D8bM2fux7.QG9yO3Yk7wO8DDea.D3k5W96wOWG', 'Trần Thị Nhân Viên', 'staff')");
            console.log("📢 Đã khởi tạo tài khoản mẫu thành công!");
        }
    });

    // Kiểm tra và thêm Sách mẫu
    db.get("SELECT COUNT(*) AS count FROM books", (err, row) => {
        if (!err && row.count === 0) {
            db.run("INSERT INTO books (title, author, category, quantity) VALUES ('Lập trình Node.js cơ bản', 'Nguyễn Văn A', 'Công nghệ thông tin', 5)");
            db.run("INSERT INTO books (title, author, category, quantity) VALUES ('Cấu trúc dữ liệu và Giải thuật', 'Trần Văn B', 'Công nghệ thông tin', 3)");
            db.run("INSERT INTO books (title, author, category, quantity) VALUES ('Đắc Nhân Tâm', 'Dale Carnegie', 'Kỹ năng sống', 10)");
            console.log("📚 Bảng Sách trống: Đã tự động thêm sách mẫu!");
        }
    });

    // Kiểm tra và thêm Độc giả mẫu
    db.get("SELECT COUNT(*) AS count FROM readers", (err, row) => {
        if (!err && row.count === 0) {
            db.run("INSERT INTO readers (fullname, phone, class_name) VALUES ('Nguyễn Hoàng Tuấn', '0912345678', 'CNTT1-K15')");
            db.run("INSERT INTO readers (fullname, phone, class_name) VALUES ('Lê Thị Mai', '0987654321', 'Kế Toán 2')");
            console.log("👤 Bảng Độc giả trống: Đã tự động thêm độc giả mẫu!");
        }
    });
});

// Hàm giả lập cú pháp .query của mysql2 để chạy mượt các file routes
db.query = function (sql, params, callback) {
    if (typeof params === "function") {
        callback = params;
        params = [];
    }
    const isSelect = sql.trim().toUpperCase().startsWith("SELECT");
    if (isSelect) {
        this.all(sql, params, (err, rows) => {
            callback(err, rows);
        });
    } else {
        this.run(sql, params, function (err) {
            callback(err, this);
        });
    }
};

module.exports = db;