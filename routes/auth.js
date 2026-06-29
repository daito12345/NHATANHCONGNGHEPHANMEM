const express = require("express");
const bcrypt = require("bcrypt");
const router = express.Router();
const db = require("../config/db");

router.post("/register", async (req, res) => {
    let { username, password, fullname, role } = req.body;
    
    // Kiểm tra role, nếu trống hoặc sai thì mặc định là 'staff'
    if (!role || (role !== 'admin' && role !== 'staff')) {
        role = 'staff';
    }

    try {
        const hash = await bcrypt.hash(password, 10);
        db.query(
            "INSERT INTO users(username, password, fullname, role) VALUES(?, ?, ?, ?)",
            [username, hash, fullname, role],
            (err, result) => {
                if (err) return res.status(500).send("Lỗi đăng ký: " + err.message);
                
                // ĐÃ SỬA: Thay res.send bằng res.redirect để trình duyệt tự chuyển trang
                res.redirect("/login.html");
            }
        );
    } catch (err) {
        res.status(500).send("Lỗi mã hóa mật khẩu");
    }
});

router.post("/login", (req, res) => {
    const { username, password } = req.body;
    db.query("SELECT * FROM users WHERE username = ?", [username], async (err, result) => {
        if (err || result.length === 0) return res.send("Tài khoản không tồn tại");
        
        const user = result[0];
        const check = await bcrypt.compare(password, user.password);
        if (!check) return res.send("Sai mật khẩu");
        
        req.session.user = user;

        res.redirect("/dashboard.html"); 
    });
});

router.get("/logout", (req, res) => {
    // 1. Hủy session của người dùng
    req.session.destroy((err) => {
        if (err) {
            console.error("Lỗi khi đăng xuất:", err);
            return res.status(500).send("Có lỗi xảy ra khi đăng xuất.");
        }
        // 2. Chuyển hướng về trang đăng nhập
        res.redirect("/login.html");
    });
});

module.exports = router;