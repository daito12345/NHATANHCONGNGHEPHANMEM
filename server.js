const express = require("express");
const bodyParser = require("body-parser");
const session = require("express-session");
const path = require("path");
const sqlite3 = require("sqlite3").verbose(); // Đảm bảo đã import sqlite3 công khai

const app = express();

// --- 1. Kết nối và Khởi tạo Database SQLite chung ---
const dbPath = path.join(__dirname, "database.db");
const db = new sqlite3.Database(dbPath, (err) => {
    if (err) {
        console.error("Lỗi kết nối SQLite:", err.message);
    } else {
        console.log("🟢 SQLite Connected (Database file created successfully)");
        // Tự động khởi tạo cấu trúc bảng chuẩn nếu chưa tồn tại
        db.serialize(() => {
            db.run(`CREATE TABLE IF NOT EXISTS books (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                title TEXT NOT NULL,
                author TEXT,
                category TEXT,
                quantity INTEGER DEFAULT 0
            )`);
            db.run(`CREATE TABLE IF NOT EXISTS readers (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                fullname TEXT NOT NULL,
                phone TEXT,
                class_name TEXT
            )`);
            db.run(`CREATE TABLE IF NOT EXISTS borrow (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                reader_id INTEGER,
                book_id INTEGER,
                borrow_date TEXT,
                return_deadline TEXT,
                return_date TEXT,
                status TEXT DEFAULT 'borrowed'
            )`);
        });
    }
});

// Chia sẻ đối tượng kết nối db này cho toàn bộ các file route con sử dụng chung
global.db = db;

// --- 2. Cấu hình Middleware ---
app.use(bodyParser.urlencoded({ extended: true }));
app.use(bodyParser.json());
app.use(express.static("public"));

app.use(session({
    secret: "library_secret",
    resave: false,
    saveUninitialized: false
}));

// --- 3. Cấu hình các Tuyến đường API (Routes) ---
app.use("/auth", require("./routes/auth"));
app.use("/books", require("./routes/books"));
app.use("/readers", require("./routes/readers"));
app.use("/borrow", require("./routes/borrow"));
// ĐÃ SỬA: Đồng bộ lại đúng đường dẫn gốc /statistics để Frontend fetch mượt mà
app.use("/statistics", require("./routes/statistics"));

// --- 4. Tuyến đường phục vụ giao diện (HTML) ---
app.get("/", (req, res) => res.sendFile(path.join(__dirname, "views", "login.html")));
app.get("/login.html", (req, res) => res.sendFile(path.join(__dirname, "views", "login.html")));
app.get("/register.html", (req, res) => res.sendFile(path.join(__dirname, "views", "register.html")));

app.get("/dashboard.html", (req, res) => {
    if (!req.session.user) return res.redirect("/login.html");
    res.sendFile(path.join(__dirname, "views", "dashboard.html"));
});

app.get("/books.html", (req, res) => {
    if (!req.session.user) return res.redirect("/login.html");
    res.sendFile(path.join(__dirname, "views", "books.html"));
});

app.get("/borrow.html", (req, res) => {
    if (!req.session.user) return res.redirect("/login.html");
    res.sendFile(path.join(__dirname, "views", "borrow.html"));
});

app.get("/readers.html", (req, res) => {
    if (!req.session.user) return res.redirect("/login.html");
    res.sendFile(path.join(__dirname, "views", "readers.html"));
});

app.get("/statistics.html", (req, res) => {
    if (!req.session.user) return res.redirect("/login.html");
    res.sendFile(path.join(__dirname, "views", "statistics.html"));
});

app.get("/logout", (req, res) => {
    req.session.destroy();
    res.redirect("/login.html");
});

// --- 5. Khởi động Máy chủ ---
app.listen(3000, () => {
    console.log("🚀 Server running tại địa chỉ: http://localhost:3000");
});