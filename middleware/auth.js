// 1. Kiểm tra xem người dùng đã đăng nhập hay chưa
function isLoggedIn(req, res, next) {
    if (req.session && req.session.user) {
        next();
    } else {
        res.redirect("/"); // Chuyển hướng về route gốc (nơi chứa trang đăng nhập)
    }
}

// 2. Kiểm tra quyền Admin (Chống sập nếu user chưa đăng nhập)
function isAdmin(req, res, next) {
    if (req.session && req.session.user && req.session.user.role === "admin") {
        next();
    } else {
        res.status(403).send("Không có quyền truy cập (Yêu cầu quyền Admin)");
    }
}

// 3. Kiểm tra quyền Nhân viên hoặc Admin
function isStaff(req, res, next) {
    if (
        req.session && 
        req.session.user && 
        (req.session.user.role === "staff" || req.session.user.role === "admin")
    ) {
        next();
    } else {
        res.status(403).send("Không có quyền truy cập (Yêu cầu quyền Nhân viên trở lên)");
    }
}

// Xuất các hàm dạng Object chuẩn chỉnh để các file router gọi tới
module.exports = {
    isLoggedIn,
    isAdmin,
    isStaff
};