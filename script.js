const $ = id => document.getElementById(id);

let farmer = JSON.parse(localStorage.getItem("agrisathi_farmer") || "null");
let crops = JSON.parse(localStorage.getItem("agrisathi_crops") || "[]");
let tasks = JSON.parse(localStorage.getItem("agrisathi_tasks") || "[]");
let editingCropId = null;
function save(key, value) {
    localStorage.setItem(key, JSON.stringify(value));
}

// Escape HTML
function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, c => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
    }[c]));
}

// Dashboard
function showDashboard() {
    if (!farmer) return;

    $("authSection").hidden = true;
    $("dashboard").hidden = false;
    $("logoutBtn").hidden = false;

    $("welcomeName").textContent = farmer.name;
    $("welcomePlace").textContent = farmer.village + " • Your farm workspace"
  renderCrops();
renderTasks();
updateDashboardStats();
loadCropsFromServer();
}

// Crop Progress
function getCropProgress(status) {

    const progress = {
        "Planted": 10,
        "Growing": 50,
        "Ready to Harvest": 90,
        "Harvested": 100
    };

    return progress[status] || 10;
}
// Get Started
$("getStartedBtn").addEventListener("click", () => {
    $("authSection").scrollIntoView({ behavior: "smooth" });
});

// Registration
$("registerForm").addEventListener("submit", e => {
    e.preventDefault();

    const mobile = $("mobile").value.trim();

    if (!/^[6-9]\d{9}$/.test(mobile)) {
        $("authMessage").textContent =
            "Please enter a valid 10-digit Indian mobile number.";
        return;
    }

   farmer = {
    name: $("farmerName").value.trim(),
    mobile: mobile,
    village: $("village").value.trim(),
    password: $("password").value
};

    $("registerForm").hidden = true;
    $("otpForm").hidden = false;
$("loginForm").hidden = true;

    $("authMessage").textContent =
        "Demo OTP sent. Enter 123456 to verify.";
});


// OTP Verification
$("otpForm").addEventListener("submit", async e => {
    e.preventDefault();

    if ($("otp").value.trim() !== "123456") {
        $("authMessage").textContent =
            "Incorrect OTP. Please try 123456 in demo mode.";
        return;
    }

    $("authMessage").textContent = "Creating your account...";

    try {
        const response = await fetch("http://localhost:5000/api/auth/register", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(farmer)
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Registration failed");
        }

        farmer = {
            ...data.farmer,
            verified: true
        };

        save("agrisathi_farmer", farmer);

        $("authMessage").textContent =
            "Registration successful!";

        showDashboard();

    } catch (error) {
        $("authMessage").textContent = error.message;
    }
});
// Back Button
$("backBtn").addEventListener("click", () => {
    $("otpForm").hidden = true;
    $("registerForm").hidden = false;
    $("authMessage").textContent = "";
});
// Switch to Login Form
$("showLoginBtn").addEventListener("click", () => {

    $("registerForm").hidden = true;
    $("otpForm").hidden = true;
    $("loginForm").hidden = false;

    $("authTitle").textContent = "Login to your farmer account";
    $("authMessage").textContent = "";
});

// Switch to Registration Form
$("showRegisterBtn").addEventListener("click", () => {

    $("loginForm").hidden = true;
    $("registerForm").hidden = false;

    $("authTitle").textContent = "Create your farmer account";
    $("authMessage").textContent = "";
});

// Farmer Login API
$("loginForm").addEventListener("submit", async e => {

    e.preventDefault();

    const mobile = $("loginMobile").value.trim();
    const password = $("loginPassword").value;

    $("authMessage").textContent = "Logging in...";

    try {

        const response = await fetch("http://localhost:5000/api/auth/login", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ mobile, password })
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Login failed");
        }

        farmer = {
            ...data.farmer,
            verified: true
        };

        save("agrisathi_farmer", farmer);

        $("loginForm").reset();

        $("authMessage").textContent = "Login successful!";

        showDashboard();

    } catch (error) {

        $("authMessage").textContent = error.message;

    }
});
// FORGOT PASSWORD BUTTON
$("forgotPasswordBtn").addEventListener("click", () => {

    $("loginForm").hidden = true;
    $("registerForm").hidden = true;
    $("otpForm").hidden = true;

    $("resetPasswordForm").hidden = false;

    $("resetMobile").value = $("loginMobile").value.trim();

    $("authTitle").textContent = "Reset Your Password";
    $("authMessage").textContent = "";

});


// BACK TO LOGIN BUTTON
$("backToLoginBtn").addEventListener("click", () => {

    $("resetPasswordForm").hidden = true;
    $("registerForm").hidden = true;
    $("otpForm").hidden = true;

    $("loginForm").hidden = false;

    $("authTitle").textContent = "Farmer Login";
    $("authMessage").textContent = "";

});


// RESET PASSWORD API
$("resetPasswordForm").addEventListener("submit", async e => {

    e.preventDefault();

    const mobile = $("resetMobile").value.trim();
    const otp = $("resetOtp").value.trim();
    const newPassword = $("newPassword").value;

    $("authMessage").textContent = "Resetting password...";

    try {

        const response = await fetch(
            "http://localhost:5000/api/auth/reset-password",
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    mobile,
                    otp,
                    newPassword
                })
            }
        );

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Password reset failed");
        }

        $("resetPasswordForm").reset();

        $("resetPasswordForm").hidden = true;
        $("loginForm").hidden = false;

        $("loginMobile").value = mobile;

        $("authTitle").textContent = "Farmer Login";

        $("authMessage").textContent =
            "Password reset successful! Please login with your new password.";

    } catch (error) {

        $("authMessage").textContent = error.message;

    }

});
// Logout
$("logoutBtn").addEventListener("click", () => {

    farmer = null;

    localStorage.removeItem("agrisathi_farmer");

    $("dashboard").hidden = true;
    $("authSection").hidden = false;
    $("logoutBtn").hidden = true;

    $("registerForm").hidden = false;
    $("otpForm").hidden = true;

    $("authMessage").textContent = "";
});
// ADD / UPDATE CROP - MONGODB
$("cropForm").addEventListener("submit", async e => {
    e.preventDefault();

    const name = $("cropName").value.trim();
    const area = Number($("cropArea").value);
    const sowing = $("sowingDate").value;
    const harvest = $("harvestDate").value;
    const status = $("cropStatus").value;

    const farmerId = farmer?.id || farmer?._id;

    if (!farmerId) {
        alert("Please login again to save crops.");
        return;
    }

    if (!name || !Number.isFinite(area) || area <= 0 || !sowing) {
        alert("Please enter valid crop details.");
        return;
    }

    if (harvest && harvest < sowing) {
        alert("Harvest date cannot be before sowing date.");
        return;
    }

    try {
        const isEditing = editingCropId !== null;

        const url = isEditing
            ? `http://localhost:5000/api/crops/${editingCropId}`
            : "http://localhost:5000/api/crops";

        const response = await fetch(url, {
            method: isEditing ? "PUT" : "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                farmerId,
                name,
                area,
                sowing,
                harvest,
                status
            })
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Crop operation failed");
        }

        await loadCropsFromServer();

        editingCropId = null;
        e.target.reset();

        alert(data.message);

    } catch (error) {
        alert(error.message);
        console.error("Crop Error:", error);
    }
});


// FETCH CROPS FROM MONGODB
async function loadCropsFromServer() {

    const farmerId = farmer?.id || farmer?._id;

    if (!farmerId) return;

    try {
        const response = await fetch(
            `http://localhost:5000/api/crops/${farmerId}`
        );

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Unable to fetch crops");
        }

        crops = data;

        save("agrisathi_crops", crops);

        renderCrops();

        updateDashboardStats();

    } catch (error) {
        console.error("Crop Fetch Error:", error);
    }
}


// DISPLAY CROPS
function renderCrops() {

    $("cropList").innerHTML = crops.length
        ? crops.map(c => `
            <div class="saved-item">

                <div>
                    <b>${escapeHtml(c.name)}</b>

                    <span class="crop-status ${escapeHtml(c.status || "Planted").toLowerCase().replaceAll(" ", "-")}">
                        ${escapeHtml(c.status || "Planted")}
                    </span>

                    <div class="progress-container">
                        <div class="progress-bar">
                            <div class="progress-fill"
                                style="width:${getCropProgress(c.status || "Planted")}%">
                            </div>
                        </div>

                        <small>${getCropProgress(c.status || "Planted")}% Complete</small>
                    </div>

                    <small>
                        ${escapeHtml(c.area)} acres •
                        Sowing: ${escapeHtml(String(c.sowing).slice(0, 10))}
                        ${c.harvest ? " • Harvest: " + escapeHtml(String(c.harvest).slice(0, 10)) : ""}
                    </small>
                </div>

                <div>
                    <button class="text-btn"
                        onclick="editCrop('${c._id || c.id}')">
                        Edit
                    </button>

                    <button class="text-btn"
                        onclick="deleteCrop('${c._id || c.id}')">
                        Delete
                    </button>
                </div>

            </div>
        `).join("")
        : '<p class="empty">No crop added yet. Add your first crop above.</p>';

    $("taskCrop").innerHTML =
        '<option value="">General farm task</option>' +
        crops.map(c =>
            `<option value="${escapeHtml(c.name)}">${escapeHtml(c.name)}</option>`
        ).join("");
}


// EDIT CROP
function editCrop(id) {

    const crop = crops.find(c =>
        String(c._id || c.id) === String(id)
    );

    if (!crop) return;

    editingCropId = id;

    $("cropName").value = crop.name;
    $("cropArea").value = crop.area;
    $("sowingDate").value = String(crop.sowing).slice(0, 10);
    $("harvestDate").value = crop.harvest
        ? String(crop.harvest).slice(0, 10)
        : "";

    $("cropStatus").value = crop.status || "Planted";

    $("cropName").focus();
}


// DELETE CROP FROM MONGODB
async function deleteCrop(id) {

    if (!confirm("Are you sure you want to delete this crop?")) {
        return;
    }

    const farmerId = farmer?.id || farmer?._id;

    try {
        const response = await fetch(
            `http://localhost:5000/api/crops/${id}`,
            {
                method: "DELETE",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({ farmerId })
            }
        );

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Crop deletion failed");
        }

        await loadCropsFromServer();

        alert(data.message);

    } catch (error) {
        alert(error.message);
        console.error("Crop Delete Error:", error);
    }
}
// Dashboard Statistics
function updateDashboardStats() {

    $("totalCrops").textContent = crops.length;

    const totalArea = crops.reduce(
        (sum, c) => sum + Number(c.area || 0), 0
    );

   $("totalArea").textContent = totalArea.toFixed(1);

    $("growingCrops").textContent =
        crops.filter(c => c.status === "Growing").length;

    $("harvestedCrops").textContent =
        crops.filter(c => c.status === "Harvested").length;

    $("pendingTasks").textContent =
        tasks.filter(t => !t.done).length;
}

// ADD NEW FARM TASK
$("taskForm").addEventListener("submit", e => {
    e.preventDefault();

    const taskName = $("taskName").value.trim();
    const taskDate = $("taskDate").value;
    const taskCrop = $("taskCrop").value;

    if (!taskName || !taskDate) {
        alert("Please enter task name and date.");
        return;
    }
    const today = new Date();
const todayDate = new Date(
    today.getTime() - today.getTimezoneOffset() * 60000
).toISOString().split("T")[0];

if (taskDate < todayDate) {
    alert("Past dates are not allowed. Please select today or a future date.");
    return;
}

    const task = {
        id: Date.now(),
        name: taskName,
        date: taskDate,
        crop: taskCrop,
        done: false
    };

    tasks.push(task);

    save("agrisathi_tasks", tasks);

    e.target.reset();

    renderTasks();
    updateDashboardStats();

    alert("Farm activity scheduled successfully!");
});

// Display Tasks
function renderTasks() {

    $("taskList").innerHTML = tasks.length
        ? tasks.slice().sort((a, b) => a.date.localeCompare(b.date))
            .map(t => `
                <div class="saved-item task-row">

                    <label class="${t.done ? 'done' : ''}">

                        <input type="checkbox"
                            ${t.done ? 'checked' : ''}
                            onchange="toggleTask(${t.id})">

                        <span>
                            <b>${escapeHtml(t.name)}</b>

                            <small>
                                ${escapeHtml(t.date)} •
                                ${escapeHtml(t.crop || "General farm task")}
                            </small>
                        </span>

                    </label>

                    <div>
                        <button class="text-btn"
                            onclick="editTask(${t.id})">
                            Edit
                        </button>

                        <button class="text-btn"
                            onclick="deleteTask(${t.id})">
                            Delete
                        </button>
                    </div>

                </div>
            `).join("")
        : '<p class="empty">No activities yet. Add your first task.</p>';
        updateDashboardStats();
}

// Edit Task
function editTask(id) {

    const task = tasks.find(t => t.id === id);

    if (!task) return;

    $("taskName").value = task.name;
    $("taskDate").value = task.date;
    $("taskCrop").value = task.crop || "";

    tasks = tasks.filter(t => t.id !== id);

    save("agrisathi_tasks", tasks);

    renderTasks();

    $("taskName").focus();
}

// Complete Task
function toggleTask(id) {

    tasks = tasks.map(t =>
        t.id === id ? { ...t, done: !t.done } : t
    );

    save("agrisathi_tasks", tasks);

    renderTasks();
}

// Delete Task
function deleteTask(id) {

    tasks = tasks.filter(t => t.id !== id);

    save("agrisathi_tasks", tasks);

    renderTasks();
}



// WEATHER API
$("weatherBtn").addEventListener("click", async () => {

    const city = $("weatherCity").value.trim();

    if (!city) {
        $("weatherResult").innerHTML =
            "<p>Please enter a city name.</p>";
        return;
    }

    const result = $("weatherResult");

    result.innerHTML = "<p>Loading weather...</p>";

    try {

        // Step 1: Find City

        const geoURL =
            `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=en&format=json`;

        const geoResponse = await fetch(geoURL);

        if (!geoResponse.ok) {
            throw new Error("Unable to find city.");
        }

        const geoData = await geoResponse.json();

        if (!geoData.results || geoData.results.length === 0) {
            throw new Error("City not found.");
        }

        const place = geoData.results[0];

        // Step 2: Get Weather

        const weatherURL =
            `https://api.open-meteo.com/v1/forecast?latitude=${place.latitude}&longitude=${place.longitude}&current=temperature_2m,relative_humidity_2m,wind_speed_10m,precipitation`;

        const weatherResponse = await fetch(weatherURL);

        if (!weatherResponse.ok) {
            throw new Error("Weather API failed.");
        }

        const weatherData = await weatherResponse.json();

        const current = weatherData.current;

        if (!current) {
            throw new Error("Weather data unavailable.");
        }

        // Step 3: Display Weather

        result.innerHTML = `

            <h3>
                ${escapeHtml(place.name)},
                ${escapeHtml(place.country)}
            </h3>

            <h2>${current.temperature_2m} °C</h2>

            <p>
                Humidity:
                ${current.relative_humidity_2m}%
            </p>

            <p>
                Wind Speed:
                ${current.wind_speed_10m} km/h
            </p>

            <p>
                Precipitation:
                ${current.precipitation} mm
            </p>

            <small>Live weather data</small>

        `;

    } catch (error) {

        result.innerHTML =
            `<p>${escapeHtml(error.message || "Weather data could not be loaded.")}</p>`;

    }

});

// Check Existing Farmer
if (farmer?.verified) {
    showDashboard();
}