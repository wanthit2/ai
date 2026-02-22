const API_URL = "http://localhost:3000";

window.onload = async function() {
    // 1. ดึง ID จาก URL (?id=...)
    const urlParams = new URLSearchParams(window.location.search);
    const shopId = urlParams.get('id');

    if (!shopId) {
        alert("ไม่พบรหัสร้านค้า");
        window.location.href = "restaurants.html";
        return;
    }

    try {
        // 2. ดึงข้อมูลรายละเอียดร้าน
        const shopRes = await fetch(`${API_URL}/get-shop/${shopId}`);
        if (!shopRes.ok) throw new Error('Network response was not ok');
        const shop = await shopRes.json();

        // แสดงข้อมูลพื้นฐาน
        document.getElementById("resName").textContent = shop.name;
        document.getElementById("resDetail").textContent = shop.hashtags || "#ร้านเด็ด";
        
        if (shop.image_url) {
            document.getElementById("resImage").src = `${API_URL}/uploads/${shop.image_url}`;
        }

        // 3. จัดการแผนที่ (ป้องกันปัญหาพิกัดว่าง)
        if (shop.lat && shop.lng) {
            // ใช้ Google Maps Embed API แบบพิกัด
            const embedUrl = `https://www.google.com/maps?q=${shop.lat},${shop.lng}&output=embed`;
            document.getElementById("mapFrame").src = embedUrl;
        } else {
            document.querySelector(".map-container").innerHTML = "<p style='padding:20px;'>ไม่ได้ระบุตำแหน่งร้าน</p>";
        }

        // 4. ดึงข้อมูลเมนูอาหาร
        loadMenus(shopId);

    } catch (err) {
        console.error("Fetch Error:", err);
        document.getElementById("resName").textContent = "ไม่พบข้อมูลร้านค้า";
    }
};

async function loadMenus(shopId) {
    const menuList = document.getElementById("menuList");
    try {
        const foodRes = await fetch(`${API_URL}/get-foods/${shopId}`);
        const foods = await foodRes.json();

        if (foods.length === 0) {
            menuList.innerHTML = "<p style='padding:20px;'>ร้านนี้ยังไม่มีรายการอาหาร</p>";
            return;
        }

        menuList.innerHTML = ""; // ล้างหน้าจอ
        foods.forEach(food => {
            const foodImg = food.image_url 
                ? `${API_URL}/uploads/${food.image_url}` 
                : 'https://via.placeholder.com/150?text=Food';

            menuList.innerHTML += `
                <div class="menu-item">
                    <img src="${foodImg}" alt="${food.name}" onerror="this.src='https://via.placeholder.com/150?text=Error'">
                    <div class="menu-info">
                        <h4>${food.name}</h4>
                        <p class="price">฿${food.price}</p>
                    </div>
                </div>
            `;
        });
    } catch (err) {
        menuList.innerHTML = "<p>ไม่สามารถโหลดเมนูได้</p>";
    }
}

function goBack() {
    window.location.href = "restaurants.html"; // หรือใช้ window.history.back();
}