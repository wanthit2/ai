const API = "http://localhost:3000";

/* REGISTER */
function register() {
  const username = document.getElementById("username").value;
  const email = document.getElementById("email").value;
  const password = document.getElementById("password").value;

  fetch(`${API}/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, email, password }),
  })
    .then(res => res.json())
    .then(data => {
      alert(data.message);
      window.location.href = "login.html";
    });
}

/* LOGIN */
function login() {
  const username = document.getElementById("loginUsername").value;
  const password = document.getElementById("loginPassword").value;

  fetch(`${API}/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, password }),
  })
    .then(res => res.json())
    .then(data => {
      console.log("Response from Server:", data); // 👈 เพิ่มบรรทัดนี้เพื่อเช็คค่าใน F12

      if (data.username) {
        localStorage.setItem("user", data.username);
        
        // ตรวจสอบว่า API ส่งคำว่า role หรือ type มากันแน่
        const userRole = data.role || data.type; 
        localStorage.setItem("role", userRole);

        if (userRole === "admin") {
          window.location.href = "admin_dashboard.html";
        } else {
          window.location.href = "home.html";
        }
      } else {
        alert(data.message || "Login Failed");
      }
    });
}

/* ===== PAGE ACCESS CHECK ===== */
window.onload = function() {
  const user = localStorage.getItem("user");
  const role = localStorage.getItem("role");

  // เช็คหน้า Home (สำหรับ User ทั่วไป)
  if (window.location.pathname.includes("home.html")) {
    if (!user) {
      window.location.href = "login.html";
    } else {
      document.getElementById("welcomeText").innerText = "Hello, " + user + " 👋";
    }
  }

  // เช็คหน้า Admin Dashboard (ต้องเป็น admin เท่านั้น)
  if (window.location.pathname.includes("admin_dashboard.html")) {
    if (!user || role !== "admin") {
      alert("คุณไม่มีสิทธิ์เข้าถึงหน้านี้");
      window.location.href = "home.html"; // เตะกลับไปหน้า User หรือ Login
    } else {
      // ถ้ามี element ชื่อ adminName ให้แสดงชื่อผู้ใช้
      const adminNameElem = document.getElementById("adminName");
      if (adminNameElem) adminNameElem.innerText = "ผู้ดูแลระบบ: " + user;
    }
  }
};

/* ===== LOGOUT ===== */
function logout() {
  // ลบข้อมูลทั้งหมดที่เก็บไว้ (ทั้ง user และ role)
  localStorage.clear(); 
  window.location.href = "login.html";
}

