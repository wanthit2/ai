const express = require("express");
const cors = require("cors");
const bodyParser = require("body-parser");
const bcrypt = require("bcrypt");
const multer = require("multer");
const path = require("path");
const db = require("./db");

const app = express();
app.use(cors());
app.use(express.json()); // ใช้แบบนี้แทน bodyParser ได้เลยในเวอร์ชันใหม่
app.use(express.urlencoded({ extended: true }));

// เปิดโฟลเดอร์ให้เข้าถึงรูปภาพจากหน้าบ้านได้
app.use('/uploads', express.static('uploads'));

// ตั้งค่าการเก็บรูปภาพ
const storage = multer.diskStorage({
    destination: './uploads/',
    filename: (req, file, cb) => {
        cb(null, 'shop-' + Date.now() + path.extname(file.originalname));
    }
});
const upload = multer({ storage: storage });

/* ================= AUTHENTICATION ================= */
app.post("/register", async (req, res) => {
    const { username, email, password } = req.body;
    const hashedPassword = await bcrypt.hash(password, 10);
    const sql = "INSERT INTO users (username, email, password, type) VALUES (?, ?, ?, 'user')";
    db.query(sql, [username, email, hashedPassword], (err, result) => {
        if (err) return res.status(500).json({ message: "Error or Username exists" });
        res.json({ message: "User registered successfully" });
    });
});

app.post("/login", (req, res) => {
    const { username, password } = req.body;
    db.query("SELECT * FROM users WHERE username = ?", [username], async (err, result) => {
        if (err) return res.status(500).json({ message: "Database error" });
        if (result.length === 0) return res.status(401).json({ message: "User not found" });
        const user = result[0];
        const match = await bcrypt.compare(password, user.password);
        if (!match) return res.status(401).json({ message: "Incorrect password" });
        res.json({ message: "Login successful", username: user.username, role: user.type });
    });
});

/* ================= SHOP MANAGEMENT (ADMIN) ================= */

// เพิ่มร้านค้าแบบมีรูป, แฮชแท็ก และพิกัด
app.post("/add-shop", upload.single('shopImage'), (req, res) => {
    const { shopName, hashtags, lat, lng } = req.body;
    const imageUrl = req.file ? req.file.filename : null;

    const sql = "INSERT INTO shops (name, hashtags, lat, lng, image_url) VALUES (?, ?, ?, ?, ?)";
    db.query(sql, [shopName, hashtags, lat, lng, imageUrl], (err, result) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ message: "บันทึกร้านค้าเรียบร้อยแล้ว!" });
    });
});

app.get("/get-shops", (req, res) => {
    db.query("SELECT * FROM shops", (err, results) => {
        if (err) return res.status(500).json(err);
        res.json(results);
    });
});

/* =================== FOOD MANAGEMENT (ฉบับแก้ไข) =================== */
app.post("/add-food", upload.single('foodImage'), (req, res) => {
    // รับข้อมูลตัวหนังสือจาก req.body
    const { shopId, foodName, price, category } = req.body; // ต้องมี category ตรงนี้
    // รับชื่อไฟล์รูปภาพจาก req.file
    const imageUrl = req.file ? req.file.filename : null;

    // แก้ไข SQL ให้เพิ่มช่อง image_url ด้วย
    const sql = "INSERT INTO foods (shop_id, name, price, image_url) VALUES (?, ?, ?, ?)";
    
    db.query(sql, [shopId, foodName, price, imageUrl], (err, result) => {
        if (err) {
            console.error("Database Error:", err);
            return res.status(500).json({ error: err.message });
        }
        res.json({ message: "เพิ่มเมนูอาหารสำเร็จ!" });
    });
});

/* ================= USER PROFILE ================= */
app.get("/user/:username", (req, res) => {
    db.query("SELECT username, email FROM users WHERE username=?", [req.params.username], (err, result) => {
        if (err || result.length === 0) return res.status(404).json({ message: "User not found" });
        res.json(result[0]);
    });
});

// ดึงรายละเอียดร้านค้ารายหนึ่ง
app.get("/get-shop/:id", (req, res) => {
    const sql = "SELECT * FROM shops WHERE id = ?";
    db.query(sql, [req.params.id], (err, result) => {
        if (err) return res.status(500).json(err);
        res.json(result[0]);
    });
});

// ดึงเมนูอาหารของร้านนั้นๆ
app.get("/get-foods/:shopId", (req, res) => {
    const sql = "SELECT * FROM foods WHERE shop_id = ?";
    db.query(sql, [req.params.shopId], (err, results) => {
        if (err) return res.status(500).json(err);
        res.json(results);
    });
});

app.post("/add-review", (req, res) => {
    const { userName, restaurantName, rating, comment } = req.body;
    const sql = "INSERT INTO reviews (user_name, restaurant_name, rating, comment) VALUES (?, ?, ?, ?)";
    db.query(sql, [userName, restaurantName, rating, comment], (err, result) => {
        if (err) return res.status(500).json(err);
        res.json({ message: "ส่งรีวิวสำเร็จ ขอบคุณครับ!" });
    });
});

app.get("/get-reviews", (req, res) => {
    const sql = "SELECT * FROM reviews ORDER BY created_at DESC";
    db.query(sql, (err, results) => {
        if (err) return res.status(500).json(err);
        res.json(results);
    });
});

app.get("/get-all-foods", (req, res) => {
    // คำสั่ง SQL ที่ดึงข้อมูลอาหาร และ JOIN กับตารางร้านค้าเพื่อเอาชื่อร้านมาแสดง
    const sql = `
        SELECT foods.*, shops.name AS shop_name 
        FROM foods 
        JOIN shops ON foods.shop_id = shops.id
    `;
    db.query(sql, (err, results) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(results);
    });
});

// 1. API ดึงข้อมูลอาหารรายเมนู
app.get("/get-food/:id", (req, res) => {
    const sql = "SELECT * FROM foods WHERE id = ?";
    db.query(sql, [req.params.id], (err, result) => {
        if (err) return res.status(500).send(err);
        res.json(result[0]);
    });
});

// 2. API อัปเดตข้อมูลอาหาร
app.post("/update-food", upload.single('foodImage'), (req, res) => {
    const { id, name, price, category } = req.body;
    let sql = "";
    let params = [];

    if (req.file) {
        // ถ้ามีการอัปโหลดรูปใหม่
        sql = "UPDATE foods SET name = ?, price = ?, category = ?, image_url = ? WHERE id = ?";
        params = [name, price, category, req.file.filename, id];
    } else {
        // ถ้าใช้รูปเดิม
        sql = "UPDATE foods SET name = ?, price = ?, category = ? WHERE id = ?";
        params = [name, price, category, id];
    }

    db.query(sql, params, (err, result) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ message: "อัปเดตข้อมูลสำเร็จ!" });
    });
});

// ดึงอาหารทั้งหมดพร้อมชื่อร้านค้า (ใช้ JOIN)
app.get("/get-all-foods", (req, res) => {
    const sql = `
        SELECT foods.*, shops.name AS shop_name 
        FROM foods 
        LEFT JOIN shops ON foods.shop_id = shops.id 
        ORDER BY foods.id DESC
    `;
    db.query(sql, (err, result) => {
        if (err) return res.status(500).json(err);
        res.json(result);
    });
});

// API สำหรับลบ
app.delete("/delete-food/:id", (req, res) => {
    db.query("DELETE FROM foods WHERE id = ?", [req.params.id], (err, result) => {
        if (err) return res.status(500).json(err);
        res.json({ message: "ลบเมนูเรียบร้อย!" });
    });
});

// API สำหรับดึงข้อมูลอาหาร "เฉพาะจานเดียว" ตาม ID (สำหรับหน้าแก้ไข)
app.get("/get-food/:id", (req, res) => {
    const foodId = req.params.id;
    const sql = "SELECT * FROM foods WHERE id = ?";
    
    db.query(sql, [foodId], (err, result) => {
        if (err) {
            console.error("Database Error:", err);
            return res.status(500).json({ error: "เกิดข้อผิดพลาดในการดึงข้อมูล" });
        }
        
        if (result.length === 0) {
            return res.status(404).json({ message: "ไม่พบข้อมูลอาหารที่ระบุ" });
        }
        
        // ส่งข้อมูลอาหารจานนั้นกลับไป (เป็น Object ตัวเดียว)
        res.json(result[0]);
    });
});


// เริ่มต้น Server ครั้งเดียวพอครับ
const PORT = 3000;
app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));