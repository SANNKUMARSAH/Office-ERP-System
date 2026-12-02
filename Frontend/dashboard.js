// ============================================================
// OFFICE ERP - DASHBOARD.JS
// ============================================================

// ============================================================
// API & LOGIN INFORMATION
// ============================================================

const demoMode = new URLSearchParams(location.search).get("demo") === "1";
const token = demoMode ? null : localStorage.getItem("token");
const API_URL = "http://localhost:5000/api";

const isLoggedIn = localStorage.getItem("isLoggedIn");

const employeeId = demoMode ? "DEMO" : localStorage.getItem("employeeId") || "";
const employeeName = demoMode ? "Office Manager" : localStorage.getItem("employeeName") || "Employee";
const userRole = demoMode ? "Admin" : localStorage.getItem("role") || "Employee";


// ============================================================
// LOGIN CHECK
// ============================================================

if (!demoMode && isLoggedIn !== "true") {
    window.location.href = "index.html";
}


// ============================================================
// GLOBAL VARIABLES
// ============================================================

let employeeRecords = [];
let attendanceRecords = [];
let leaveRecords = [];
let taskRecords = [];
let payrollRecords = [];


// ============================================================
// DOM ELEMENTS
// ============================================================

const employeeNameElement = document.getElementById("employeeName");
const employeeIdElement = document.getElementById("employeeId");
const userAvatar = document.getElementById("userAvatar");
const userRoleElement = document.getElementById("userRole");

const currentDateElement = document.getElementById("currentDate");

const pageTitle = document.getElementById("pageTitle");
const pageDescription = document.getElementById("pageDescription");
const pageContent = document.getElementById("pageContent");

const logoutBtn = document.getElementById("logoutBtn");

if (demoMode) {
    document.body.classList.add("demo-mode");
    document.addEventListener("submit", event => {
        event.preventDefault();
        event.stopImmediatePropagation();
        alert("The demo workspace is read-only.");
    }, true);
    logoutBtn.textContent = "Exit demo";
}

function workspaceFetch(url, options = {}) {
    return demoMode ? officeDemo.request(url, options) : fetch(url, options);
}


// ============================================================
// USER INFORMATION
// ============================================================

if (employeeNameElement) {
    employeeNameElement.textContent = employeeName;
}

if (employeeIdElement) {
    employeeIdElement.textContent = demoMode ? "Read-only demo" : employeeId;
}

if (userAvatar) {
    userAvatar.textContent = employeeName.charAt(0).toUpperCase();
}

if (userRoleElement) {
    userRoleElement.textContent = userRole;
}

if (currentDateElement) {
    const today = new Date();

    currentDateElement.textContent = today.toLocaleDateString(
        "en-IN",
        {
            weekday: "long",
            year: "numeric",
            month: "long",
            day: "numeric"
        }
    );
}


// ============================================================
// API HEADERS
// ============================================================

function getHeaders() {
    return {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${token}`
    };
}


// ============================================================
// API REQUEST FUNCTION
// ============================================================


async function apiRequest(url, options = {}) {
    try {
        const token = demoMode ? null : localStorage.getItem("token");

        const response = await workspaceFetch(url, {
            ...options,
            headers: {
                ...getHeaders(),
                ...(options.headers || {}),
                ...(token
                    ? { "Authorization": `Bearer ${token}` }
                    : {})
            }
        });

        const data = await response.json();

        if (response.status === 401) {
            console.error("Authentication failed:", data.message);
            throw new Error(data.message || "Invalid or expired token.");
        }

        if (!response.ok) {
            throw new Error(
                data.message || "Something went wrong."
            );
        }

        return data;

    } catch (error) {
        console.error("API ERROR:", error);
        throw error;
    }
}



// ============================================================
// ROLE PERMISSIONS
// ============================================================

function applyRolePermissions() {

    const adminMenus =
        document.querySelectorAll(".admin-menu");

    const adminCards =
        document.querySelectorAll(".admin-card");

    if (userRole !== "Admin") {

        adminMenus.forEach(menu => {
            menu.style.display = "none";
        });

        adminCards.forEach(card => {
            card.style.display = "none";
        });
    }
}


// ============================================================
// MENU CLICK - ERP + CRM ROLE PERMISSIONS
// ============================================================

document.querySelectorAll("[data-page]").forEach(menu => {

    menu.addEventListener("click", function () {

        const page = this.getAttribute("data-page");

        // ADMIN ONLY PAGES
        const adminOnlyPages = [
            "settings"
        ];

        // ADMIN + MANAGEMENT PAGES
        const managementPages = [
            "employees",
            "reports",
            "customers",
            "leads",
            "followups"
        ];

        // Check Admin-only permissions
        if (
            adminOnlyPages.includes(page) &&
            userRole !== "Admin"
        ) {
            alert("You do not have permission to access this page.");
            return;
        }

        // Check Admin and Management permissions
        if (
            managementPages.includes(page) &&
            userRole !== "Admin" &&
            userRole !== "Management"
        ) {
            alert("You do not have permission to access this page.");
            return;
        }

        // Open selected page
        openPage(page);

    });

});

// ============================================================
// OPEN PAGE - ERP + CRM
// ============================================================

function openPage(page) {

    setActiveMenu(page);
    document.getElementById("dateBox").hidden = page !== "dashboard";

    switch (page) {
        case "payments":
            if (userRole === "Admin") showPayments();
            else showDashboard();
            break;


        case "dashboard":
            showDashboard();
            break;

        case "employees":
            if (userRole === "Admin" || userRole === "Management") {
                showEmployees();
            }
            break;

        case "attendance":
            showAttendance();
            break;

        case "leave":
            showLeave();
            break;

        case "tasks":
            showTasks();
            break;

        case "payroll":
            if (userRole === "Admin") {
                showPayroll();
            }
            break;

        case "reports":
            if (userRole === "Admin" || userRole === "Management") {
                showReports();
            }
            break;

        case "settings":
            if (userRole === "Admin") {
                showSettings();
            }
            break;

        case "calendar":
            showCalendar();
            break;

        // CRM MODULES
        case "customers":
        case "leads":
        case "followups":
            if (
                userRole === "Admin" ||
                userRole === "Management"
            ) {
                renderCRMPage(page);
            } else {
                alert("You do not have permission to access this page.");
                showDashboard();
            }
            break;

        default:
            showDashboard();
    }
}


 // ============================================================
 // PAYMENTS MODULE
 // ============================================================



async function showPayments() {
    pageTitle.textContent = "Payment history";
    pageDescription.textContent = "Review recorded customer payments.";
    pageContent.innerHTML = `<div class="workspace-panel"><p class="workspace-message" id="paymentList" role="status">Loading payments…</p></div>`;
    const list = document.getElementById("paymentList");
    try {
        const payments = await apiRequest(`${API_URL}/payments`);
        if (!Array.isArray(payments)) throw new Error("Unexpected payments response");
        if (!payments.length) {
            list.textContent = "No payment records yet.";
            return;
        }
        const currency = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2 });
        list.outerHTML = `<div class="table-container"><table class="workspace-table">
            <thead><tr><th>Customer</th><th>Reference</th><th>Amount</th><th>Status</th><th>Recorded</th></tr></thead>
            <tbody>${payments.map(payment => `<tr><td><strong>${escapeHtml(payment.customerName)}</strong></td>
            <td>${escapeHtml(payment.description)}</td><td>${escapeHtml(currency.format(payment.amount))}</td>
            <td>${workspaceStatus(payment.status)}</td><td>${escapeHtml(formatDate(payment.createdAt))}</td></tr>`).join("")}</tbody>
        </table></div>`;
    } catch {
        list.textContent = "Payment history could not be loaded.";
    }
}

// ============================================================
// ACTIVE MENU
// ============================================================

function setActiveMenu(page) {
    document.querySelectorAll(".sidebar [data-page]").forEach(item => {
        const active = item.dataset.page === page;
        item.classList.toggle("active", active);
        if (active) item.setAttribute("aria-current", "page");
        else item.removeAttribute("aria-current");
    });
}

const overviewModules = [
    { route: "employees", endpoint: "employees", label: "Active employees", detail: "Employee directory", admin: true, count: rows => rows.filter(row => row.status === "Active").length },
    { route: "attendance", endpoint: "attendance", label: "Present today", detail: "Attendance records", count: rows => rows.filter(row => row.status === "Present" && formatDate(row.date) === formatDate(new Date())).length },
    { route: "leave", endpoint: "leaves", label: "Pending leave", detail: "Leave requests", count: rows => rows.filter(row => row.status === "Pending").length },
    { route: "tasks", endpoint: "tasks", label: "Open tasks", detail: "Task register", count: rows => rows.filter(row => row.status === "Pending" || row.status === "In Progress").length }
];

function workspaceStatus(status) {
    const tone = { Pending:"amber", "In Progress":"blue", Completed:"green", Paid:"green", Failed:"red" }[status] || "neutral";
    return `<span class="workspace-status ${tone}">${escapeHtml(status || "Unknown")}</span>`;
}

function showDashboard() {
    setActiveMenu("dashboard");
    pageTitle.textContent = "Operations overview";
    pageDescription.textContent = "People, attendance and work across your office.";
    document.getElementById("dateBox").hidden = false;
    const modules = overviewModules.filter(module => !module.admin || userRole === "Admin");
    const firstName = employeeName.trim().split(/\s+/)[0] || "there";
    pageContent.innerHTML = `
        ${demoMode ? '<p class="demo-notice"><strong>Demo workspace</strong> · Fictional records. Browse any module in read-only mode.</p>' : ""}
        <section class="operations-hero">
            <div><h2>Welcome, ${escapeHtml(firstName)}.</h2><p>Review the queue and see what needs attention today.</p></div>
            <button type="button" onclick="openPage('calendar')">Open calendar</button>
        </section>
        <section class="operations-metrics" aria-label="Office metrics">
            ${modules.map(module => `<button type="button" class="operation-metric" onclick="openPage('${module.route}')">
                <span>${module.label}</span><strong data-metric="${module.endpoint}">…</strong><small>${module.detail}</small>
            </button>`).join("")}
        </section>
        <div class="operations-grid">
            <section class="workspace-panel">
                <div class="workspace-panel-header"><h2>Needs attention</h2><button type="button" onclick="openPage('tasks')">View tasks</button></div>
                <div id="attentionQueue" aria-live="polite"><p class="workspace-message">Loading open work…</p></div>
            </section>
            <section class="workspace-panel">
                <div class="workspace-panel-header"><h2>Shortcuts</h2></div>
                <div class="workspace-shortcuts">
                    <button type="button" onclick="openPage('attendance')"><strong>Attendance register</strong><small>View attendance records</small></button>
                    <button type="button" onclick="openPage('leave')"><strong>Leave requests</strong><small>View requests and status</small></button>
                    ${userRole === "Admin" ? `<button type="button" onclick="openPage('payroll')"><strong>Payroll register</strong><small>Review salary and payment status</small></button>` : ""}
                </div>
            </section>
        </div>`;
    loadDashboardStats(modules, document.getElementById("attentionQueue"));
}

function extractRecords(response, endpoint) {
    if (Array.isArray(response)) return response;
    return [response?.data, response?.[endpoint]].find(Array.isArray) || [];
}

async function loadDashboardStats(modules, queue) {
    const entries = await Promise.all(modules.map(async module => {
        const element = pageContent.querySelector(`[data-metric="${module.endpoint}"]`);
        try {
            const rows = extractRecords(await apiRequest(`${API_URL}/${module.endpoint}`), module.endpoint);
            element.textContent = module.count(rows);
            return [module.endpoint, rows];
        } catch {
            element.textContent = "—";
            element.title = "Data unavailable";
            return [module.endpoint, null];
        }
    }));
    if (!queue.isConnected) return;

    const { tasks, leaves } = Object.fromEntries(entries);
    const attention = [
        ...(tasks || []).filter(task => task.status === "Pending" || task.status === "In Progress").map(task => ({
            title: task.title, meta: task.assignedTo, date: task.dueDate, status: task.status, route: "tasks"
        })),
        ...(leaves || []).filter(leave => leave.status === "Pending").map(leave => ({
            title: leave.leaveType, meta: leave.employeeId, date: leave.fromDate || leave.startDate, status: leave.status, route: "leave"
        }))
    ].sort((first, second) => String(first.date || "").localeCompare(String(second.date || ""))).slice(0, 6);
    const unavailable = !tasks || !leaves;
    queue.innerHTML = `
        ${unavailable ? '<p class="workspace-message">Some work records could not be loaded.</p>' : ""}
        ${attention.length ? `<div class="table-container"><table class="workspace-table">
            <thead><tr><th>Item</th><th>Due / starts</th><th>Status</th></tr></thead>
            <tbody>${attention.map(item => `<tr><td><button type="button" class="queue-link" onclick="openPage('${item.route}')">${escapeHtml(item.title)}</button>
                <small>${escapeHtml(item.meta)}</small></td><td>${escapeHtml(formatDate(item.date))}</td><td>${workspaceStatus(item.status)}</td></tr>`).join("")}</tbody>
        </table></div>` : unavailable ? "" : '<p class="workspace-message">No open tasks or pending leave requests.</p>'}
    `;
}

// ============================================================
// EMPLOYEES PAGE
// ============================================================
function showEmployees() {

    if (userRole !== "Admin") {
        alert("Admin access required.");
        return;
    }

    pageTitle.textContent = "Employees";

    pageDescription.textContent =
        "Manage all office employees.";

    pageContent.innerHTML = `

        <div class="employee-page">

            <div class="employee-top">

                <div>
                    <h2>Employee Management</h2>

                    <p>
                        Add, update and manage employees.
                    </p>
                </div>

                <button
                    class="employee-btn"
                    onclick="showEmployeeForm()"
                >
                    + Add Employee
                </button>

            </div>

            <div id="employeeFormContainer"></div>

            <div id="employeeTableContainer">
                <div class="loading">
                    Loading employees...
                </div>
            </div>

        </div>
    `;

    loadEmployees();
}
// ============================================================
// EMPLOYEE FORM
// ============================================================

function showEmployeeForm(editId = "") {

    if (userRole !== "Admin") {
        alert("Admin access required.");
        return;
    }

    const container =
        document.getElementById("employeeFormContainer");

    const employee =
        employeeRecords.find(item => item._id === editId);

    container.innerHTML = `

        <div class="employee-form-box">

            <h3>
                ${employee ? "Edit Employee" : "Add Employee"}
            </h3>

            <form
                id="employeeForm"
                onsubmit="saveEmployee(event)"
            >

                <input
                    type="hidden"
                    id="employeeRecordId"
                    value="${employee ? employee._id : ""}"
                >

                <div class="form-grid">

                    <div class="form-group">

                        <label>Employee ID</label>

                        <input
                            type="text"
                            id="employeeFormId"
                            value="${employee ? escapeHtml(employee.employeeId) : ""}"
                            ${employee ? "readonly" : ""}
                            required
                        >

                    </div>

                    <div class="form-group">

                        <label>Name</label>

                        <input
                            type="text"
                            id="employeeFormName"
                            value="${employee ? escapeHtml(employee.name) : ""}"
                            required
                        >

                    </div>

                    <div class="form-group">

                        <label>Email</label>

                        <input
                            type="email"
                            id="employeeFormEmail"
                            value="${employee ? escapeHtml(employee.email) : ""}"
                            required
                        >

                    </div>

                    <div class="form-group">

                        <label>Password</label>

                        <input
                            type="password"
                            id="employeeFormPassword"
                            placeholder="${employee ? "Leave blank to keep old password" : ""}"
                            ${employee ? "" : "required"}
                        >

                    </div>

                    <div class="form-group">

                        <label>Department</label>

                        <input
                            type="text"
                            id="employeeFormDepartment"
                            value="${employee ? escapeHtml(employee.department) : ""}"
                            required
                        >

                    </div>

                    <div class="form-group">

                        <label>Designation</label>

                        <input
                            type="text"
                            id="employeeFormDesignation"
                            value="${employee ? escapeHtml(employee.designation) : ""}"
                            required
                        >

                    </div>

                    <div class="form-group">

                        <label>Phone</label>

                        <input
                            type="text"
                            id="employeeFormPhone"
                            value="${employee ? escapeHtml(employee.phone || "") : ""}"
                        >

                    </div>

                    <div class="form-group">

                        <label>Role</label>

                        <select id="employeeFormRole">

                            <option
                                value="Employee"
                                ${employee?.role === "Employee" ? "selected" : ""}
                            >
                                Employee
                            </option>

                            <option
                                value="Admin"
                                ${employee?.role === "Admin" ? "selected" : ""}
                            >
                                Admin
                            </option>

                        </select>

                    </div>

                    <div class="form-group">

                        <label>Status</label>

                        <select id="employeeFormStatus">

                            <option
                                value="Active"
                                ${employee?.status === "Active" ? "selected" : ""}
                            >
                                Active
                            </option>

                            <option
                                value="Inactive"
                                ${employee?.status === "Inactive" ? "selected" : ""}
                            >
                                Inactive
                            </option>

                        </select>

                    </div>

                </div>

                <div class="form-buttons">

                    <button
                        type="submit"
                        class="employee-btn"
                    >
                        ${employee ? "Update Employee" : "Save Employee"}
                    </button>

                    <button
                        type="button"
                        class="cancel-btn"
                        onclick="closeEmployeeForm()"
                    >
                        Cancel
                    </button>

                </div>

            </form>

        </div>
    `;
}


// ============================================================
// SAVE EMPLOYEE
// ============================================================

async function saveEmployee(event) {

    event.preventDefault();

    try {

        const id =
            document.getElementById(
                "employeeRecordId"
            ).value;

        const data = {

            employeeId:
                document.getElementById(
                    "employeeFormId"
                ).value.trim(),

            name:
                document.getElementById(
                    "employeeFormName"
                ).value.trim(),

            email:
                document.getElementById(
                    "employeeFormEmail"
                ).value.trim(),

            department:
                document.getElementById(
                    "employeeFormDepartment"
                ).value.trim(),

            designation:
                document.getElementById(
                    "employeeFormDesignation"
                ).value.trim(),

            phone:
                document.getElementById(
                    "employeeFormPhone"
                ).value.trim(),

            role:
                document.getElementById(
                    "employeeFormRole"
                ).value,

            status:
                document.getElementById(
                    "employeeFormStatus"
                ).value
        };

        const password =
            document.getElementById(
                "employeeFormPassword"
            ).value;

        if (password) {
            data.password = password;
        }

        if (id) {

            await apiRequest(
                `${API_URL}/employees/${id}`,
                {
                    method: "PUT",
                    body: JSON.stringify(data)
                }
            );

            alert("Employee updated successfully.");

        } else {

            await apiRequest(
                `${API_URL}/employees`,
                {
                    method: "POST",
                    body: JSON.stringify(data)
                }
            );

            alert("Employee created successfully.");
        }

        loadEmployees();

    } catch (error) {

        alert(error.message);
    }
}


// ============================================================
// LOAD EMPLOYEES
// ============================================================

async function loadEmployees() {

    try {

        const result =
            await apiRequest(
                `${API_URL}/employees`
            );

        employeeRecords =
            result.data || [];

        const container =
            document.getElementById(
                "employeeTableContainer"
            );

        if (!employeeRecords.length) {

            container.innerHTML = `
                <div class="empty-state">
                    No employees found.
                </div>
            `;

            return;
        }

        container.innerHTML = `

            <div class="table-container">

                <table>

                    <thead>

                        <tr>

                            <th>Employee ID</th>
                            <th>Name</th>
                            <th>Email</th>
                            <th>Department</th>
                            <th>Designation</th>
                            <th>Role</th>
                            <th>Status</th>
                            <th>Action</th>

                        </tr>

                    </thead>

                    <tbody>

                        ${employeeRecords.map(employee => `

                            <tr>

                                <td>
                                    ${escapeHtml(employee.employeeId)}
                                </td>

                                <td>
                                    ${escapeHtml(employee.name)}
                                </td>

                                <td>
                                    ${escapeHtml(employee.email)}
                                </td>

                                <td>
                                    ${escapeHtml(employee.department)}
                                </td>

                                <td>
                                    ${escapeHtml(employee.designation)}
                                </td>

                                <td>
                                    ${escapeHtml(employee.role)}
                                </td>

                                <td>
                                    ${escapeHtml(employee.status)}
                                </td>

                                <td>

                                    <button
                                        class="edit-btn"
                                        onclick="showEmployeeForm('${employee._id}')"
                                    >
                                        Edit
                                    </button>

                                    <button
                                        class="delete-btn"
                                        onclick="deleteEmployee('${employee._id}')"
                                    >
                                        Delete
                                    </button>

                                </td>

                            </tr>

                        `).join("")}

                    </tbody>

                </table>

            </div>
        `;

    } catch (error) {

        document.getElementById(
            "employeeTableContainer"
        ).innerHTML = `
            <div class="error-message">
                ${escapeHtml(error.message)}
            </div>
        `;
    }
}


// ============================================================
// DELETE EMPLOYEE
// ============================================================

async function deleteEmployee(id) {

    if (userRole !== "Admin") {
        alert("Admin access required.");
        return;
    }

    const confirmDelete =
        confirm(
            "Are you sure you want to delete this employee?"
        );

    if (!confirmDelete) return;

    try {

        await apiRequest(
            `${API_URL}/employees/${id}`,
            {
                method: "DELETE"
            }
        );

        alert("Employee deleted successfully.");

        loadEmployees();

    } catch (error) {

        alert(error.message);
    }
}


// ============================================================
// CLOSE EMPLOYEE FORM
// ============================================================

function closeEmployeeForm() {

    const container =
        document.getElementById(
            "employeeFormContainer"
        );

    if (container) {
        container.innerHTML = "";
    }
}


// ============================================================
// ATTENDANCE PAGE
// ============================================================

// ============================================================
// ATTENDANCE PAGE
// ============================================================

function showAttendance() {

    pageTitle.textContent = "Attendance";

    pageDescription.textContent =
        "Track and manage employee attendance.";

    pageContent.innerHTML = `

        <div class="attendance-page">

            <div class="attendance-top">

                <div>
                    <h2>Attendance Management</h2>

                    <p>
                        Track employee attendance and daily status.
                    </p>
                </div>

                <button
                    class="attendance-btn"
                    onclick="showAttendanceForm()"
                >
                    + Mark Attendance
                </button>

            </div>

            <div id="attendanceFormContainer"></div>

            <div id="attendanceTableContainer">

                <div class="loading">
                    Loading attendance...
                </div>

            </div>

        </div>
    `;

    loadAttendance();
}

// ============================================================
// ATTENDANCE FORM
// ============================================================

function showAttendanceForm() {

    const container =
        document.getElementById(
            "attendanceFormContainer"
        );

    container.innerHTML = `

        <div class="attendance-form-box">

            <h3>Mark Attendance</h3>

            <form
                onsubmit="saveAttendance(event)"
            >

                <div class="form-grid">

                    ${
                        userRole === "Admin"
                            ? `
                                <div class="form-group">

                                    <label>
                                        Employee ID
                                    </label>

                                    <input
                                        type="text"
                                        id="attendanceEmployeeId"
                                        required
                                    >

                                </div>
                            `
                            : `
                                <input
                                    type="hidden"
                                    id="attendanceEmployeeId"
                                    value="${escapeHtml(employeeId)}"
                                >
                            `
                    }

                    <div class="form-group">

                        <label>Date</label>

                        <input
                            type="date"
                            id="attendanceDate"
                            required
                        >

                    </div>

                    <div class="form-group">

                        <label>Status</label>

                        <select
                            id="attendanceStatus"
                            required
                        >

                            <option value="Present">
                                Present
                            </option>

                            <option value="Absent">
                                Absent
                            </option>

                            <option value="Late">
                                Late
                            </option>

                            <option value="Half Day">
                                Half Day
                            </option>

                        </select>

                    </div>

                </div>

                <div class="form-buttons">

                    <button
                        type="submit"
                        class="attendance-btn"
                    >
                        Save Attendance
                    </button>

                    <button
                        type="button"
                        class="cancel-btn"
                        onclick="closeAttendanceForm()"
                    >
                        Cancel
                    </button>

                </div>

            </form>

        </div>
    `;
}


// ============================================================
// SAVE ATTENDANCE
// ============================================================

async function saveAttendance(event) {

    event.preventDefault();

    try {

        const data = {

            employeeId:
                document.getElementById(
                    "attendanceEmployeeId"
                ).value.trim(),

            date:
                document.getElementById(
                    "attendanceDate"
                ).value,

            status:
                document.getElementById(
                    "attendanceStatus"
                ).value
        };

        await apiRequest(
            `${API_URL}/attendance`,
            {
                method: "POST",
                body: JSON.stringify(data)
            }
        );

        alert(
            "Attendance saved successfully."
        );

        loadAttendance();

    } catch (error) {

        alert(error.message);
    }
}


// ============================================================
// LOAD ATTENDANCE
// ============================================================

async function loadAttendance() {

    try {

        const result =
            await apiRequest(
                `${API_URL}/attendance`
            );

        attendanceRecords =
            result.data || [];

        const container =
            document.getElementById(
                "attendanceTableContainer"
            );

        if (!attendanceRecords.length) {

            container.innerHTML = `
                <div class="empty-state">
                    No attendance records found.
                </div>
            `;

            return;
        }

        container.innerHTML = `

            <div class="table-container">

                <table>

                    <thead>

                        <tr>

                            <th>Employee ID</th>
                            <th>Date</th>
                            <th>Status</th>

                            ${
                                userRole === "Admin"
                                    ? "<th>Action</th>"
                                    : ""
                            }

                        </tr>

                    </thead>

                    <tbody>

                        ${attendanceRecords.map(item => `

                            <tr>

                                <td>
                                    ${escapeHtml(item.employeeId)}
                                </td>

                                <td>
                                    ${formatDate(item.date)}
                                </td>

                                <td>
                                    ${escapeHtml(item.status)}
                                </td>

                                ${
                                    userRole === "Admin"
                                        ? `
                                            <td>

                                                <button
                                                    class="delete-btn"
                                                    onclick="deleteAttendance('${item._id}')"
                                                >
                                                    Delete
                                                </button>

                                            </td>
                                        `
                                        : ""
                                }

                            </tr>

                        `).join("")}

                    </tbody>

                </table>

            </div>
        `;

    } catch (error) {

        document.getElementById(
            "attendanceTableContainer"
        ).innerHTML = `
            <div class="error-message">
                ${escapeHtml(error.message)}
            </div>
        `;
    }
}


// ============================================================
// DELETE ATTENDANCE
// ============================================================

async function deleteAttendance(id) {

    if (userRole !== "Admin") {
        alert("Admin access required.");
        return;
    }

    if (!confirm("Delete this attendance record?")) {
        return;
    }

    try {

        await apiRequest(
            `${API_URL}/attendance/${id}`,
            {
                method: "DELETE"
            }
        );

        alert(
            "Attendance deleted successfully."
        );

        loadAttendance();

    } catch (error) {

        alert(error.message);
    }
}


function closeAttendanceForm() {

    const container =
        document.getElementById(
            "attendanceFormContainer"
        );

    if (container) {
        container.innerHTML = "";
    }
}


// ============================================================
// LEAVE PAGE
// ============================================================

function showLeave() {

    pageTitle.textContent = "Leave";

    pageDescription.textContent =
        userRole === "Admin"
            ? "Manage employee leave requests."
            : "Manage your leave requests.";

    pageContent.innerHTML = `

        <div class="leave-page">

            <div class="leave-top">

                <div>

                    <h2>Leave Management</h2>

                    <p>
                        Submit and manage leave requests.
                    </p>

                </div>

                <button
                    class="leave-btn"
                    onclick="showLeaveForm()"
                >
                    + Apply Leave
                </button>

            </div>

            <div id="leaveFormContainer"></div>

            <div id="leaveTableContainer">
                <div class="loading">
                    Loading leave records...
                </div>
            </div>

        </div>
    `;

    loadLeaves();
}


// ============================================================
// LEAVE FORM
// ============================================================

function showLeaveForm() {

    const container =
        document.getElementById(
            "leaveFormContainer"
        );

    container.innerHTML = `

        <div class="leave-form-box">

            <h3>Apply Leave</h3>

            <form
                onsubmit="saveLeave(event)"
            >

                <div class="form-grid">

                    ${
                        userRole === "Admin"
                            ? `
                                <div class="form-group">

                                    <label>
                                        Employee ID
                                    </label>

                                    <input
                                        type="text"
                                        id="leaveEmployeeId"
                                        required
                                    >

                                </div>
                            `
                            : `
                                <input
                                    type="hidden"
                                    id="leaveEmployeeId"
                                    value="${escapeHtml(employeeId)}"
                                >
                            `
                    }

                    <div class="form-group">

                        <label>Leave Type</label>

                        <select id="leaveType">

                            <option value="Casual Leave">
                                Casual Leave
                            </option>

                            <option value="Sick Leave">
                                Sick Leave
                            </option>

                            <option value="Earned Leave">
                                Earned Leave
                            </option>

                        </select>

                    </div>

                    <div class="form-group">

                        <label>Start Date</label>

                        <input
                            type="date"
                            id="leaveStartDate"
                            required
                        >

                    </div>

                    <div class="form-group">

                        <label>End Date</label>

                        <input
                            type="date"
                            id="leaveEndDate"
                            required
                        >

                    </div>

                    <div class="form-group">

                        <label>Reason</label>

                        <textarea
                            id="leaveReason"
                            rows="3"
                            required
                        ></textarea>

                    </div>

                </div>

                <div class="form-buttons">

                    <button
                        type="submit"
                        class="leave-btn"
                    >
                        Submit Leave
                    </button>

                    <button
                        type="button"
                        class="cancel-btn"
                        onclick="closeLeaveForm()"
                    >
                        Cancel
                    </button>

                </div>

            </form>

        </div>
    `;
}


// ============================================================
// SAVE LEAVE
// ============================================================

async function saveLeave(event) {

    event.preventDefault();

    try {

        const data = {

            employeeId:
                document.getElementById(
                    "leaveEmployeeId"
                ).value.trim(),

            leaveType:
                document.getElementById(
                    "leaveType"
                ).value,

            fromDate:
                document.getElementById(
                    "leaveStartDate"
                ).value,

            toDate:
                document.getElementById(
                    "leaveEndDate"
                ).value,

            reason:
                document.getElementById(
                    "leaveReason"
                ).value.trim()
        };

        data.employeeName = employeeName;
        if (userRole === "Admin" && data.employeeId.toUpperCase() !== employeeId.toUpperCase()) {
            const employees = extractRecords(await apiRequest(`${API_URL}/employees`), "employees");
            const employee = employees.find(record => record.employeeId === data.employeeId.toUpperCase());
            if (!employee) throw new Error("Employee ID was not found.");
            data.employeeName = employee.name;
        }
        if (data.fromDate > data.toDate) throw new Error("End date must be on or after the start date.");

        await apiRequest(
            `${API_URL}/leaves`,
            {
                method: "POST",
                body: JSON.stringify(data)
            }
        );

        alert(
            "Leave request submitted successfully."
        );

        loadLeaves();

    } catch (error) {

        alert(error.message);
    }
}


// ============================================================
// LOAD LEAVES
// ============================================================

async function loadLeaves() {

    try {

        const result =
            await apiRequest(
                `${API_URL}/leaves`
            );

        leaveRecords =
            result.data || [];

        const container =
            document.getElementById(
                "leaveTableContainer"
            );

        if (!leaveRecords.length) {

            container.innerHTML = `
                <div class="empty-state">
                    No leave records found.
                </div>
            `;

            return;
        }

        container.innerHTML = `

            <div class="table-container">

                <table>

                    <thead>

                        <tr>

                            <th>Employee ID</th>
                            <th>Type</th>
                            <th>Start</th>
                            <th>End</th>
                            <th>Reason</th>
                            <th>Status</th>

                            ${
                                userRole === "Admin"
                                    ? "<th>Action</th>"
                                    : ""
                            }

                        </tr>

                    </thead>

                    <tbody>

                        ${leaveRecords.map(item => `

                            <tr>

                                <td>
                                    ${escapeHtml(item.employeeId)}
                                </td>

                                <td>
                                    ${escapeHtml(item.leaveType)}
                                </td>

                                <td>
                                    ${formatDate(item.fromDate || item.startDate)}
                                </td>

                                <td>
                                    ${formatDate(item.toDate || item.endDate)}
                                </td>

                                <td>
                                    ${escapeHtml(item.reason || "")}
                                </td>

                                <td>
                                    ${escapeHtml(item.status || "Pending")}
                                </td>

                                ${
                                    userRole === "Admin"
                                        ? `
                                            <td>

                                                ${
                                                    item.status === "Pending"
                                                        ? `
                                                            <button
                                                                class="approve-btn"
                                                                onclick="updateLeaveStatus('${item._id}', 'Approved')"
                                                            >
                                                                Approve
                                                            </button>

                                                            <button
                                                                class="reject-btn"
                                                                onclick="updateLeaveStatus('${item._id}', 'Rejected')"
                                                            >
                                                                Reject
                                                            </button>
                                                        `
                                                        : ""
                                                }

                                                <button
                                                    class="delete-btn"
                                                    onclick="deleteLeave('${item._id}')"
                                                >
                                                    Delete
                                                </button>

                                            </td>
                                        `
                                        : ""
                                }

                            </tr>

                        `).join("")}

                    </tbody>

                </table>

            </div>
        `;

    } catch (error) {

        document.getElementById(
            "leaveTableContainer"
        ).innerHTML = `
            <div class="error-message">
                ${escapeHtml(error.message)}
            </div>
        `;
    }
}


// ============================================================
// UPDATE LEAVE STATUS
// ============================================================

async function updateLeaveStatus(id, status) {

    if (userRole !== "Admin") {
        alert("Admin access required.");
        return;
    }

    try {

        await apiRequest(
            `${API_URL}/leaves/${id}`,
            {
                method: "PUT",
                body: JSON.stringify({
                    status
                })
            }
        );

        alert(
            `Leave ${status.toLowerCase()} successfully.`
        );

        loadLeaves();

    } catch (error) {

        alert(error.message);
    }
}


// ============================================================
// DELETE LEAVE
// ============================================================

async function deleteLeave(id) {

    if (userRole !== "Admin") {
        alert("Admin access required.");
        return;
    }

    if (!confirm("Delete this leave record?")) {
        return;
    }

    try {

        await apiRequest(
            `${API_URL}/leaves/${id}`,
            {
                method: "DELETE"
            }
        );

        alert(
            "Leave deleted successfully."
        );

        loadLeaves();

    } catch (error) {

        alert(error.message);
    }
}


function closeLeaveForm() {

    const container =
        document.getElementById(
            "leaveFormContainer"
        );

    if (container) {
        container.innerHTML = "";
    }
}


// ============================================================
// TASK PAGE
// ============================================================

function showTasks() {

    pageTitle.textContent = "Tasks";

    pageDescription.textContent =
        userRole === "Admin"
            ? "Create and manage employee tasks."
            : "View and update your assigned tasks.";

    pageContent.innerHTML = `

        <div class="task-page">

            <div class="task-top">

                <div>

                    <h2>Task Management</h2>

                    <p>
                        ${
                            userRole === "Admin"
                                ? "Assign and manage employee tasks."
                                : "Manage your assigned tasks."
                        }
                    </p>

                </div>

                ${
                    userRole === "Admin"
                        ? `
                            <button
                                class="task-btn"
                                onclick="showTaskForm()"
                            >
                                + Create Task
                            </button>
                        `
                        : ""
                }

            </div>

            ${
                userRole === "Admin"
                    ? `<div id="taskFormContainer"></div>`
                    : ""
            }

            <div id="taskTableContainer">

                <div class="loading">
                    Loading tasks...
                </div>

            </div>

        </div>
    `;

    loadTasks();
}


// ============================================================
// TASK FORM
// ============================================================

function showTaskForm(editId = "") {

    if (userRole !== "Admin") {
        alert("Admin access required.");
        return;
    }

    const container =
        document.getElementById(
            "taskFormContainer"
        );

    const task =
        taskRecords.find(item => item._id === editId);

    container.innerHTML = `

        <div class="task-form-box">

            <h3>
                ${task ? "Edit Task" : "Create Task"}
            </h3>

            <form
                onsubmit="saveTask(event)"
            >

                <input
                    type="hidden"
                    id="taskRecordId"
                    value="${task ? task._id : ""}"
                >

                <div class="task-form-grid">

                    <div class="task-form-group">

                        <label>Task Title</label>

                        <input
                            type="text"
                            id="taskTitle"
                            value="${task ? escapeHtml(task.title) : ""}"
                            required
                        >

                    </div>

                    <div class="task-form-group">

                        <label>Employee ID</label>

                        <input
                            type="text"
                            id="taskAssignedTo"
                            value="${task ? escapeHtml(task.assignedTo) : ""}"
                            ${task ? "readonly" : ""}
                            required
                        >

                    </div>

                    <div class="task-form-group">

                        <label>Due Date</label>

                        <input
                            type="date"
                            id="taskDueDate"
                            value="${task ? getInputDate(task.dueDate) : ""}"
                            required
                        >

                    </div>

                    <div class="task-form-group">

                        <label>Priority</label>

                        <select id="taskPriority">

                            <option
                                value="Low"
                                ${task?.priority === "Low" ? "selected" : ""}
                            >
                                Low
                            </option>

                            <option
                                value="Medium"
                                ${!task || task?.priority === "Medium" ? "selected" : ""}
                            >
                                Medium
                            </option>

                            <option
                                value="High"
                                ${task?.priority === "High" ? "selected" : ""}
                            >
                                High
                            </option>

                        </select>

                    </div>

                    <div class="task-form-group">

                        <label>Description</label>

                        <textarea
                            id="taskDescription"
                            rows="4"
                        >${task ? escapeHtml(task.description || "") : ""}</textarea>

                    </div>

                </div>

                <div class="task-form-buttons">

                    <button
                        type="submit"
                        class="task-btn"
                    >
                        ${task ? "Update Task" : "Create Task"}
                    </button>

                    <button
                        type="button"
                        class="cancel-btn"
                        onclick="closeTaskForm()"
                    >
                        Cancel
                    </button>

                </div>

            </form>

        </div>
    `;
}


// ============================================================
// SAVE TASK
// ============================================================

async function saveTask(event) {

    event.preventDefault();

    try {

        const id =
            document.getElementById(
                "taskRecordId"
            ).value;

        const data = {

            title:
                document.getElementById(
                    "taskTitle"
                ).value.trim(),

            assignedTo:
                document.getElementById(
                    "taskAssignedTo"
                ).value.trim(),

            dueDate:
                document.getElementById(
                    "taskDueDate"
                ).value,

            priority:
                document.getElementById(
                    "taskPriority"
                ).value,

            description:
                document.getElementById(
                    "taskDescription"
                ).value.trim()
        };

        if (id) {

            await apiRequest(
                `${API_URL}/tasks/${id}`,
                {
                    method: "PUT",
                    body: JSON.stringify(data)
                }
            );

            alert("Task updated successfully.");

        } else {

            await apiRequest(
                `${API_URL}/tasks`,
                {
                    method: "POST",
                    body: JSON.stringify(data)
                }
            );

            alert("Task created successfully.");
        }

        loadTasks();

    } catch (error) {

        alert(error.message);
    }
}


// ============================================================
// LOAD TASKS
// ============================================================

async function loadTasks() {

    try {

        const result =
            await apiRequest(
                `${API_URL}/tasks`
            );

        taskRecords =
            result.data || [];

        const container =
            document.getElementById(
                "taskTableContainer"
            );

        if (!taskRecords.length) {

            container.innerHTML = `
                <div class="empty-state">
                    No tasks found.
                </div>
            `;

            return;
        }

        container.innerHTML = `

            <div class="table-container">

                <table>

                    <thead>

                        <tr>

                            <th>Task</th>
                            <th>Assigned To</th>
                            <th>Due Date</th>
                            <th>Priority</th>
                            <th>Status</th>
                            <th>Action</th>

                        </tr>

                    </thead>

                    <tbody>

                        ${taskRecords.map(task => `

                            <tr>

                                <td>

                                    <strong>
                                        ${escapeHtml(task.title)}
                                    </strong>

                                    <br>

                                    <small>
                                        ${escapeHtml(task.description || "")}
                                    </small>

                                </td>

                                <td>
                                    ${escapeHtml(task.assignedTo)}
                                </td>

                                <td>
                                    ${formatDate(task.dueDate)}
                                </td>

                                <td>

                                    <span
                                        class="task-priority ${getTaskPriorityClass(task.priority)}"
                                    >
                                        ${escapeHtml(task.priority)}
                                    </span>

                                </td>

                                <td>

                                    ${
                                        userRole === "Admin"
                                            ? `
                                                <select
                                                    class="task-status-select"
                                                    onchange="updateTaskStatus('${task._id}', this.value)"
                                                >

                                                    <option
                                                        value="Pending"
                                                        ${task.status === "Pending" ? "selected" : ""}
                                                    >
                                                        Pending
                                                    </option>

                                                    <option
                                                        value="In Progress"
                                                        ${task.status === "In Progress" ? "selected" : ""}
                                                    >
                                                        In Progress
                                                    </option>

                                                    <option
                                                        value="Completed"
                                                        ${task.status === "Completed" ? "selected" : ""}
                                                    >
                                                        Completed
                                                    </option>

                                                </select>
                                            `
                                            : `
                                                <select
                                                    class="task-status-select"
                                                    onchange="updateTaskStatus('${task._id}', this.value)"
                                                >

                                                    <option
                                                        value="Pending"
                                                        ${task.status === "Pending" ? "selected" : ""}
                                                    >
                                                        Pending
                                                    </option>

                                                    <option
                                                        value="In Progress"
                                                        ${task.status === "In Progress" ? "selected" : ""}
                                                    >
                                                        In Progress
                                                    </option>

                                                    <option
                                                        value="Completed"
                                                        ${task.status === "Completed" ? "selected" : ""}
                                                    >
                                                        Completed
                                                    </option>

                                                </select>
                                            `
                                    }

                                </td>

                                <td>

                                    ${
                                        userRole === "Admin"
                                            ? `
                                                <button
                                                    class="edit-btn"
                                                    onclick="showTaskForm('${task._id}')"
                                                >
                                                    Edit
                                                </button>

                                                <button
                                                    class="delete-btn"
                                                    onclick="deleteTask('${task._id}')"
                                                >
                                                    Delete
                                                </button>
                                            `
                                            : "—"
                                    }

                                </td>

                            </tr>

                        `).join("")}

                    </tbody>

                </table>

            </div>
        `;

    } catch (error) {

        document.getElementById(
            "taskTableContainer"
        ).innerHTML = `
            <div class="error-message">
                ${escapeHtml(error.message)}
            </div>
        `;
    }
}


// ============================================================
// UPDATE TASK STATUS
// ============================================================

async function updateTaskStatus(id, status) {

    try {

        await apiRequest(
            `${API_URL}/tasks/${id}`,
            {
                method: "PUT",
                body: JSON.stringify({
                    status
                })
            }
        );

        loadTasks();

    } catch (error) {

        alert(error.message);
        loadTasks();
    }
}


// ============================================================
// DELETE TASK
// ============================================================

async function deleteTask(id) {

    if (userRole !== "Admin") {
        alert("Admin access required.");
        return;
    }

    if (!confirm("Delete this task?")) {
        return;
    }

    try {

        await apiRequest(
            `${API_URL}/tasks/${id}`,
            {
                method: "DELETE"
            }
        );

        alert("Task deleted successfully.");

        loadTasks();

    } catch (error) {

        alert(error.message);
    }
}


function closeTaskForm() {

    const container =
        document.getElementById(
            "taskFormContainer"
        );

    if (container) {
        container.innerHTML = "";
    }
}


// ============================================================
// TASK STATUS CLASS
// ============================================================

function getTaskStatusClass(status) {

    if (status === "Completed") {
        return "task-completed";
    }

    if (status === "In Progress") {
        return "task-progress";
    }

    return "task-pending";
}


// ============================================================
// TASK PRIORITY CLASS
// ============================================================

function getTaskPriorityClass(priority) {

    if (priority === "High") {
        return "task-high";
    }

    if (priority === "Low") {
        return "task-low";
    }

    return "task-medium";
}


// ============================================================
// PAYROLL PAGE
// ============================================================

function showPayroll() {

    pageTitle.textContent = "Payroll";

    pageDescription.textContent =
        userRole === "Admin"
            ? "Manage employee payroll information."
            : "View your own payroll information.";

    pageContent.innerHTML = `

        <div class="payroll-page">

            <div class="payroll-top">

                <div>

                    <h2>Payroll Management</h2>

                    <p>
                        ${
                            userRole === "Admin"
                                ? "Create and manage employee salary records."
                                : "View your salary and payment records."
                        }
                    </p>

                </div>

                ${
                    userRole === "Admin"
                        ? `
                            <button
                                class="payroll-btn"
                                onclick="showPayrollForm()"
                            >
                                + Add Payroll
                            </button>
                        `
                        : ""
                }

            </div>

            ${
                userRole === "Admin"
                    ? `<div id="payrollFormContainer"></div>`
                    : ""
            }

            <div id="payrollTableContainer">

                <div class="loading">
                    Loading payroll...
                </div>

            </div>

        </div>
    `;

    loadPayroll();
}


// ============================================================
// PAYROLL FORM
// ============================================================

function showPayrollForm(editId = "") {

    if (userRole !== "Admin") {
        alert("Admin access required.");
        return;
    }

    const container =
        document.getElementById(
            "payrollFormContainer"
        );

    if (!container) return;

    const payroll =
        payrollRecords.find(
            item => item._id === editId
        );

    container.innerHTML = `

        <div class="payroll-form-box">

            <h3>
                ${payroll ? "Edit Payroll" : "Add Payroll"}
            </h3>

            <form
                id="payrollForm"
                onsubmit="savePayroll(event)"
            >

                <input
                    type="hidden"
                    id="payrollRecordId"
                    value="${payroll ? payroll._id : ""}"
                >

                <div class="payroll-form-grid">

                    <div class="payroll-form-group">

                        <label>
                            Employee ID
                        </label>

                        <input
                            type="text"
                            id="payrollEmployeeId"
                            value="${payroll ? escapeHtml(payroll.employeeId) : ""}"
                            required
                        >

                    </div>

                    <div class="payroll-form-group">

                        <label>
                            Salary Month
                        </label>

                        <input
                            type="month"
                            id="payrollSalaryMonth"
                            value="${payroll ? escapeHtml(payroll.salaryMonth) : getCurrentMonth()}"
                            required
                        >

                    </div>

                    <div class="payroll-form-group">

                        <label>
                            Basic Salary
                        </label>

                        <input
                            type="number"
                            id="payrollBasicSalary"
                            value="${payroll ? payroll.basicSalary : ""}"
                            min="0"
                            step="0.01"
                            oninput="calculateNetSalary()"
                            required
                        >

                    </div>

                    <div class="payroll-form-group">

                        <label>
                            Allowances
                        </label>

                        <input
                            type="number"
                            id="payrollAllowances"
                            value="${payroll ? payroll.allowances : 0}"
                            min="0"
                            step="0.01"
                            oninput="calculateNetSalary()"
                        >

                    </div>

                    <div class="payroll-form-group">

                        <label>
                            Deductions
                        </label>

                        <input
                            type="number"
                            id="payrollDeductions"
                            value="${payroll ? payroll.deductions : 0}"
                            min="0"
                            step="0.01"
                            oninput="calculateNetSalary()"
                        >

                    </div>

                    <div class="payroll-form-group">

                        <label>
                            Net Salary
                        </label>

                        <input
                            type="number"
                            id="payrollNetSalary"
                            value="${payroll ? payroll.netSalary : 0}"
                            readonly
                        >

                    </div>

                    <div class="payroll-form-group">

                        <label>
                            Payment Status
                        </label>

                        <select
                            id="payrollPaymentStatus"
                        >

                            <option
                                value="Pending"
                                ${!payroll || payroll.paymentStatus === "Pending" ? "selected" : ""}
                            >
                                Pending
                            </option>

                            <option
                                value="Paid"
                                ${payroll?.paymentStatus === "Paid" ? "selected" : ""}
                            >
                                Paid
                            </option>

                        </select>

                    </div>

                </div>

                <div class="payroll-form-buttons">

                    <button
                        type="submit"
                        class="payroll-btn"
                    >
                        ${payroll ? "Update Payroll" : "Save Payroll"}
                    </button>

                    <button
                        type="button"
                        class="cancel-btn"
                        onclick="closePayrollForm()"
                    >
                        Cancel
                    </button>

                </div>

            </form>

        </div>
    `;

    calculateNetSalary();
}


// ============================================================
// CALCULATE NET SALARY
// ============================================================

function calculateNetSalary() {

    const basicElement =
        document.getElementById(
            "payrollBasicSalary"
        );

    const allowanceElement =
        document.getElementById(
            "payrollAllowances"
        );

    const deductionElement =
        document.getElementById(
            "payrollDeductions"
        );

    const netElement =
        document.getElementById(
            "payrollNetSalary"
        );

    if (
        !basicElement ||
        !allowanceElement ||
        !deductionElement ||
        !netElement
    ) {
        return;
    }

    const basic =
        Number(basicElement.value) || 0;

    const allowances =
        Number(allowanceElement.value) || 0;

    const deductions =
        Number(deductionElement.value) || 0;

    const netSalary =
        basic + allowances - deductions;

    netElement.value =
        netSalary >= 0
            ? netSalary.toFixed(2)
            : "0.00";
}

// ============================================================
// SAVE PAYROLL
// ============================================================

async function savePayroll(event) {
    event.preventDefault();

    if (userRole !== "Admin") {
        alert("Admin access required.");
        return;
    }

    try {
        const id = document.getElementById("payrollRecordId").value;

        const employeeId = document
            .getElementById("payrollEmployeeId")
            .value.trim();

        const month = document
            .getElementById("payrollSalaryMonth")
            .value;

        const basicSalaryValue = document
            .getElementById("payrollBasicSalary")
            .value;

        if (!employeeId || !month || basicSalaryValue === "") {
            alert("Please enter Employee ID, Month and Basic Salary.");
            return;
        }

        const data = {
            employeeId: employeeId,
            month: month,
            basicSalary: Number(basicSalaryValue),

            allowances: Number(
                document.getElementById("payrollAllowances").value
            ) || 0,

            deductions: Number(
                document.getElementById("payrollDeductions").value
            ) || 0,

            paymentStatus: document
                .getElementById("payrollPaymentStatus")
                .value
        };

        if (
            !Number.isFinite(data.basicSalary) ||
            data.basicSalary <= 0
        ) {
            alert("Basic salary must be greater than 0.");
            return;
        }

        if (data.allowances < 0 || data.deductions < 0) {
            alert("Allowances and deductions cannot be negative.");
            return;
        }

        if (data.basicSalary + data.allowances - data.deductions < 0) {
            alert("Deductions cannot be greater than total earnings.");
            return;
        }

        if (id) {
            await apiRequest(`${API_URL}/payroll/${id}`, {
                method: "PUT",
                body: JSON.stringify(data)
            });

            alert("Payroll updated successfully.");
        } else {
            await apiRequest(`${API_URL}/payroll`, {
                method: "POST",
                body: JSON.stringify(data)
            });

            alert("Payroll created successfully.");
        }

        await loadPayroll();

    } catch (error) {
        alert(error.message);
    }
}


// ============================================================
// LOAD PAYROLL
// ============================================================

async function loadPayroll() {

    try {

        const result =
            await apiRequest(
                `${API_URL}/payroll`
            );

        payrollRecords =
            result.data || [];

        const container =
            document.getElementById(
                "payrollTableContainer"
            );

        if (!container) return;

        if (!payrollRecords.length) {

            container.innerHTML = `
                <div class="empty-state">
                    No payroll records found.
                </div>
            `;

            return;
        }

        container.innerHTML = `

            <div class="table-container">

                <table>

                    <thead>

                        <tr>

                            <th>Employee ID</th>
                            <th>Salary Month</th>
                            <th>Basic Salary</th>
                            <th>Allowances</th>
                            <th>Deductions</th>
                            <th>Net Salary</th>
                            <th>Status</th>

                            ${
                                userRole === "Admin"
                                    ? "<th>Action</th>"
                                    : ""
                            }

                        </tr>

                    </thead>

                    <tbody>

                        ${payrollRecords.map(payroll => `

                            <tr>

                                <td>
                                    ${escapeHtml(payroll.employeeId)}
                                </td>

                                <td>
                                    ${formatSalaryMonth(
                                        payroll.salaryMonth
                                    )}
                                </td>

                                <td>
                                    ${formatCurrency(
                                        payroll.basicSalary
                                    )}
                                </td>

                                <td>
                                    ${formatCurrency(
                                        payroll.allowances
                                    )}
                                </td>

                                <td>
                                    ${formatCurrency(
                                        payroll.deductions
                                    )}
                                </td>

                                <td>
                                    <strong>
                                        ${formatCurrency(
                                            payroll.netSalary
                                        )}
                                    </strong>
                                </td>

                                <td>

                                    <span
                                        class="payroll-status ${
                                            payroll.paymentStatus === "Paid"
                                                ? "payroll-paid"
                                                : "payroll-pending"
                                        }"
                                    >
                                        ${escapeHtml(
                                            payroll.paymentStatus
                                        )}
                                    </span>

                                </td>

                                ${
                                    userRole === "Admin"
                                        ? `
                                            <td>

                                                <button
                                                    class="edit-btn"
                                                    onclick="showPayrollForm('${payroll._id}')"
                                                >
                                                    Edit
                                                </button>

                                                <button
                                                    class="delete-btn"
                                                    onclick="deletePayroll('${payroll._id}')"
                                                >
                                                    Delete
                                                </button>

                                            </td>
                                        `
                                        : ""
                                }

                            </tr>

                        `).join("")}

                    </tbody>

                </table>

            </div>
        `;

    } catch (error) {

        const container =
            document.getElementById(
                "payrollTableContainer"
            );

        if (container) {

            container.innerHTML = `
                <div class="error-message">
                    ${escapeHtml(error.message)}
                </div>
            `;
        }
    }
}


// ============================================================
// DELETE PAYROLL
// ============================================================

async function deletePayroll(id) {

    if (userRole !== "Admin") {
        alert("Admin access required.");
        return;
    }

    if (!confirm("Delete this payroll record?")) {
        return;
    }

    try {

        await apiRequest(
            `${API_URL}/payroll/${id}`,
            {
                method: "DELETE"
            }
        );

        alert(
            "Payroll deleted successfully."
        );

        loadPayroll();

    } catch (error) {

        alert(error.message);
    }
}


// ============================================================
// CLOSE PAYROLL FORM
// ============================================================

function closePayrollForm() {

    const container =
        document.getElementById(
            "payrollFormContainer"
        );

    if (container) {
        container.innerHTML = "";
    }
}


// ============================================================
// REPORTS
// ============================================================

// ============================================================
// REPORTS PAGE
// ============================================================

async function showReports() {
    const content = document.getElementById("pageContent");

    content.innerHTML = `
        <div class="reports-page">

            <div class="reports-header">
                <div>
                    <h2>Reports</h2>
                    <p>Office ERP overall management report</p>
                </div>

                <button class="report-refresh-btn" onclick="showReports()">
                    ↻ Refresh
                </button>
            </div>

            <div id="reportsContent">
                <div class="reports-loading">
                    Loading reports...
                </div>
            </div>

        </div>
    `;

    try {
        const resources = ["employees", "attendance", "leaves", "tasks", "payroll"];
        const [employees, attendance, leaves, tasks, payroll] = await Promise.all(
            resources.map(async resource => extractRecords(await apiRequest(`${API_URL}/${resource}`), resource))
        );

        // ====================================================
        // EMPLOYEE SUMMARY
        // ====================================================

        const totalEmployees = employees.length;

        const activeEmployees = employees.filter(
            emp => emp.status === "Active"
        ).length;

        const inactiveEmployees = employees.filter(
            emp => emp.status === "Inactive"
        ).length;

        // ====================================================
        // ATTENDANCE SUMMARY
        // ====================================================

        const presentCount = attendance.filter(
            item =>
                item.status &&
                item.status.toLowerCase() === "present"
        ).length;

        const absentCount = attendance.filter(
            item =>
                item.status &&
                item.status.toLowerCase() === "absent"
        ).length;

        const lateCount = attendance.filter(
            item =>
                item.status &&
                item.status.toLowerCase() === "late"
        ).length;

        // ====================================================
        // LEAVE SUMMARY
        // ====================================================

        const pendingLeaves = leaves.filter(
            leave => leave.status === "Pending"
        ).length;

        const approvedLeaves = leaves.filter(
            leave => leave.status === "Approved"
        ).length;

        const rejectedLeaves = leaves.filter(
            leave => leave.status === "Rejected"
        ).length;

        // ====================================================
        // TASK SUMMARY
        // ====================================================

        const pendingTasks = tasks.filter(
            task => task.status === "Pending"
        ).length;

        const inProgressTasks = tasks.filter(
            task => task.status === "In Progress"
        ).length;

        const completedTasks = tasks.filter(
            task => task.status === "Completed"
        ).length;

        // ====================================================
        // PAYROLL SUMMARY
        // ====================================================

        const totalPayroll = payroll.reduce(
            (total, item) => total + Number(item.netSalary || 0),
            0
        );

        const paidPayroll = payroll
            .filter(item => item.paymentStatus === "Paid")
            .reduce(
                (total, item) => total + Number(item.netSalary || 0),
                0
            );

        const pendingPayroll = payroll
            .filter(item => item.paymentStatus === "Pending")
            .reduce(
                (total, item) => total + Number(item.netSalary || 0),
                0
            );

        // ====================================================
        // REPORT HTML
        // ====================================================

        document.getElementById("reportsContent").innerHTML = `

            <!-- EMPLOYEE REPORT -->

            <div class="report-section">

                <div class="report-section-title">
                    <h3>Employee Summary</h3>
                </div>

                <div class="report-cards">

                    <div class="report-card">
                        <div class="report-card-icon">👥</div>
                        <div>
                            <span>Total Employees</span>
                            <strong>${totalEmployees}</strong>
                        </div>
                    </div>

                    <div class="report-card">
                        <div class="report-card-icon">🟢</div>
                        <div>
                            <span>Active Employees</span>
                            <strong>${activeEmployees}</strong>
                        </div>
                    </div>

                    <div class="report-card">
                        <div class="report-card-icon">🔴</div>
                        <div>
                            <span>Inactive Employees</span>
                            <strong>${inactiveEmployees}</strong>
                        </div>
                    </div>

                </div>

            </div>


            <!-- ATTENDANCE REPORT -->

            <div class="report-section">

                <div class="report-section-title">
                    <h3>Attendance Summary</h3>
                </div>

                <div class="report-cards">

                    <div class="report-card">
                        <div class="report-card-icon">✅</div>
                        <div>
                            <span>Present</span>
                            <strong>${presentCount}</strong>
                        </div>
                    </div>

                    <div class="report-card">
                        <div class="report-card-icon">❌</div>
                        <div>
                            <span>Absent</span>
                            <strong>${absentCount}</strong>
                        </div>
                    </div>

                    <div class="report-card">
                        <div class="report-card-icon">⏰</div>
                        <div>
                            <span>Late</span>
                            <strong>${lateCount}</strong>
                        </div>
                    </div>

                </div>

            </div>


            <!-- LEAVE REPORT -->

            <div class="report-section">

                <div class="report-section-title">
                    <h3>Leave Summary</h3>
                </div>

                <div class="report-cards">

                    <div class="report-card">
                        <div class="report-card-icon">⏳</div>
                        <div>
                            <span>Pending</span>
                            <strong>${pendingLeaves}</strong>
                        </div>
                    </div>

                    <div class="report-card">
                        <div class="report-card-icon">✅</div>
                        <div>
                            <span>Approved</span>
                            <strong>${approvedLeaves}</strong>
                        </div>
                    </div>

                    <div class="report-card">
                        <div class="report-card-icon">❌</div>
                        <div>
                            <span>Rejected</span>
                            <strong>${rejectedLeaves}</strong>
                        </div>
                    </div>

                </div>

            </div>


            <!-- TASK REPORT -->

            <div class="report-section">

                <div class="report-section-title">
                    <h3>Task Summary</h3>
                </div>

                <div class="report-cards">

                    <div class="report-card">
                        <div class="report-card-icon">📋</div>
                        <div>
                            <span>Pending</span>
                            <strong>${pendingTasks}</strong>
                        </div>
                    </div>

                    <div class="report-card">
                        <div class="report-card-icon">🔄</div>
                        <div>
                            <span>In Progress</span>
                            <strong>${inProgressTasks}</strong>
                        </div>
                    </div>

                    <div class="report-card">
                        <div class="report-card-icon">✅</div>
                        <div>
                            <span>Completed</span>
                            <strong>${completedTasks}</strong>
                        </div>
                    </div>

                </div>

            </div>


            <!-- PAYROLL REPORT -->

            <div class="report-section">

                <div class="report-section-title">
                    <h3>Payroll Summary</h3>
                </div>

                <div class="report-cards">

                    <div class="report-card">
                        <div class="report-card-icon">💰</div>
                        <div>
                            <span>Total Payroll</span>
                            <strong>${formatCurrency(totalPayroll)}</strong>
                        </div>
                    </div>

                    <div class="report-card">
                        <div class="report-card-icon">💵</div>
                        <div>
                            <span>Paid Payroll</span>
                            <strong>${formatCurrency(paidPayroll)}</strong>
                        </div>
                    </div>

                    <div class="report-card">
                        <div class="report-card-icon">⏳</div>
                        <div>
                            <span>Pending Payroll</span>
                            <strong>${formatCurrency(pendingPayroll)}</strong>
                        </div>
                    </div>

                </div>

            </div>


            <!-- REPORT DETAILS TABLE -->

            <div class="report-section">

                <div class="report-section-title">
                    <h3>Quick Overview</h3>
                </div>

                <div class="report-table-container">

                    <table class="report-table">

                        <thead>
                            <tr>
                                <th>Module</th>
                                <th>Total Records</th>
                            </tr>
                        </thead>

                        <tbody>

                            <tr>
                                <td>Employees</td>
                                <td>${totalEmployees}</td>
                            </tr>

                            <tr>
                                <td>Attendance</td>
                                <td>${attendance.length}</td>
                            </tr>

                            <tr>
                                <td>Leave Requests</td>
                                <td>${leaves.length}</td>
                            </tr>

                            <tr>
                                <td>Tasks</td>
                                <td>${tasks.length}</td>
                            </tr>

                            <tr>
                                <td>Payroll Records</td>
                                <td>${payroll.length}</td>
                            </tr>

                        </tbody>

                    </table>

                </div>

            </div>

        `;
    } catch (error) {

        console.error("Reports Error:", error);

        document.getElementById("reportsContent").innerHTML = `
            <div class="reports-error">
                <h3>Unable to load reports</h3>
                <p>Please make sure the backend server is running.</p>
                <button class="report-refresh-btn" onclick="showReports()">
                    Try Again
                </button>
            </div>
        `;
    }
}

// ============================================================
// SETTINGS PAGE
// ============================================================

function showSettings() {

    if (userRole !== "Admin") {
        alert("Admin access required.");
        return;
    }

    pageTitle.textContent = "Settings";

    pageDescription.textContent =
        "Manage your account and system settings.";

    pageContent.innerHTML = `

        <div class="settings-page">

            <!-- ACCOUNT INFORMATION -->

            <div class="settings-section">

                <div class="settings-section-header">

                    <div>

                        <h2>Account Information</h2>

                        <p>
                            Your Office ERP account details.
                        </p>

                    </div>

                </div>


                <div class="settings-info-grid">

                    <div class="settings-info-item">

                        <span class="settings-label">
                            Employee ID
                        </span>

                        <strong>
                            ${escapeHtml(employeeId)}
                        </strong>

                    </div>


                    <div class="settings-info-item">

                        <span class="settings-label">
                            Name
                        </span>

                        <strong>
                            ${escapeHtml(employeeName)}
                        </strong>

                    </div>


                    <div class="settings-info-item">

                        <span class="settings-label">
                            Role
                        </span>

                        <strong>
                            ${escapeHtml(userRole)}
                        </strong>

                    </div>

                </div>

            </div>


            <!-- SECURITY -->

            <div class="settings-section">

                <div class="settings-section-header">

                    <div>

                        <h2>Security</h2>

                        <p>
                            Manage your account password.
                        </p>

                    </div>

                </div>


                <div class="settings-security-box">

                    <div>

                        <h3>Change Password</h3>

                        <p>
                            Update your account password.
                        </p>

                    </div>


                    <button
                        type="button"
                        class="settings-password-btn"
                        onclick="showChangePassword()"
                    >
                        Change Password
                    </button>

                </div>


                <div id="changePasswordContainer"></div>

            </div>


            <!-- SYSTEM INFORMATION -->

            <div class="settings-section">

                <div class="settings-section-header">

                    <div>

                        <h2>System Information</h2>

                        <p>
                            Office ERP system information.
                        </p>

                    </div>

                </div>


                <div class="settings-info-grid">

                    <div class="settings-info-item">

                        <span class="settings-label">
                            System
                        </span>

                        <strong>
                            Office ERP
                        </strong>

                    </div>


                    <div class="settings-info-item">

                        <span class="settings-label">
                            Version
                        </span>

                        <strong>
                            1.0.0
                        </strong>

                    </div>


                    <div class="settings-info-item">

                        <span class="settings-label">
                            Backend
                        </span>

                        <strong>
                            Connected
                        </strong>

                    </div>

                </div>

            </div>

        </div>

    `;
}


// ============================================================
// CHANGE PASSWORD FORM
// ============================================================

function showChangePassword() {

    const container =
        document.getElementById(
            "changePasswordContainer"
        );

    if (!container) {
        return;
    }


    container.innerHTML = `

        <div class="change-password-box">

            <div class="change-password-group">

                <label>
                    Current Password
                </label>

                <input
                    type="password"
                    id="currentPassword"
                    placeholder="Enter current password"
                    autocomplete="current-password"
                >

            </div>


            <div class="change-password-group">

                <label>
                    New Password
                </label>

                <input
                    type="password"
                    id="newPassword"
                    placeholder="Enter new password"
                    autocomplete="new-password"
                >

            </div>


            <div class="change-password-group">

                <label>
                    Confirm New Password
                </label>

                <input
                    type="password"
                    id="confirmPassword"
                    placeholder="Confirm new password"
                    autocomplete="new-password"
                >

            </div>


            <div class="change-password-buttons">

                <button
                    type="button"
                    class="settings-save-btn"
                    onclick="changePassword()"
                >
                    Save Password
                </button>


                <button
                    type="button"
                    class="settings-cancel-btn"
                    onclick="closeChangePassword()"
                >
                    Cancel
                </button>

            </div>

        </div>

    `;
}


// ============================================================
// CHANGE PASSWORD
// ============================================================

async function changePassword() {

    const currentPassword =
        document
            .getElementById("currentPassword")
            ?.value.trim();


    const newPassword =
        document
            .getElementById("newPassword")
            ?.value.trim();


    const confirmPassword =
        document
            .getElementById("confirmPassword")
            ?.value.trim();


    // CHECK CURRENT PASSWORD

    if (!currentPassword) {

        alert(
            "Please enter your current password."
        );

        return;
    }


    // CHECK NEW PASSWORD

    if (!newPassword) {

        alert(
            "Please enter your new password."
        );

        return;
    }


    // CHECK CONFIRM PASSWORD

    if (!confirmPassword) {

        alert(
            "Please confirm your new password."
        );

        return;
    }


    // PASSWORD LENGTH

    if (newPassword.length < 6) {

        alert(
            "New password must be at least 6 characters."
        );

        return;
    }


    // PASSWORD MATCH

    if (newPassword !== confirmPassword) {

        alert(
            "New password and confirm password do not match."
        );

        return;
    }


    // SAME PASSWORD

    if (currentPassword === newPassword) {

        alert(
            "New password must be different from current password."
        );

        return;
    }


    try {

        const saveButton =
            document.querySelector(
                ".settings-save-btn"
            );


        if (saveButton) {

            saveButton.disabled = true;

            saveButton.textContent =
                "Saving...";

        }


        const result =
            await apiRequest(
                `${API_URL}/auth/change-password`,
                {
                    method: "PUT",

                    body: JSON.stringify({

                        currentPassword:
                            currentPassword,

                        newPassword:
                            newPassword

                    })
                }
            );


        alert(
            result.message ||
            "Password changed successfully."
        );


        closeChangePassword();


    } catch (error) {

        console.error(
            "CHANGE PASSWORD ERROR:",
            error
        );


        alert(
            error.message ||
            "Unable to change password."
        );


    } finally {

        const saveButton =
            document.querySelector(
                ".settings-save-btn"
            );


        if (saveButton) {

            saveButton.disabled = false;

            saveButton.textContent =
                "Save Password";

        }

    }
}


// ============================================================
// CLOSE CHANGE PASSWORD
// ============================================================

function closeChangePassword() {

    const container =
        document.getElementById(
            "changePasswordContainer"
        );


    if (container) {

        container.innerHTML = "";

    }

}

// ============================================================
// CALENDAR
// ============================================================


function showCalendar() {
    window.location.href = demoMode ? "calendar.html?demo=1" : "calendar.html";
}

// ============================================================
// CLOSE / LOGOUT
// ============================================================

if (logoutBtn) {

    logoutBtn.addEventListener(
        "click",
        function () {

            if (demoMode) {
                window.location.href = "index.html";
                return;
            }

            const confirmLogout =
                confirm(
                    "Are you sure you want to logout?"
                );

            if (!confirmLogout) {
                return;
            }

            localStorage.removeItem("isLoggedIn");
            localStorage.removeItem("employeeId");
            localStorage.removeItem("employeeName");
            localStorage.removeItem("role");
            localStorage.removeItem("token");

            window.location.href =
                "index.html";
        }
    );
}


// ============================================================
// HELPER - FORMAT DATE
// ============================================================

function formatDate(date) {

    if (!date) {
        return "-";
    }

    const d = new Date(date);

    if (isNaN(d.getTime())) {
        return "-";
    }

    return d.toLocaleDateString(
        "en-IN",
        {
            day: "2-digit",
            month: "short",
            year: "numeric"
        }
    );
}


// ============================================================
// HELPER - INPUT DATE
// ============================================================

function getInputDate(date) {

    if (!date) {
        return "";
    }

    const d = new Date(date);

    if (isNaN(d.getTime())) {
        return "";
    }

    const year =
        d.getFullYear();

    const month =
        String(d.getMonth() + 1)
            .padStart(2, "0");

    const day =
        String(d.getDate())
            .padStart(2, "0");

    return `${year}-${month}-${day}`;
}


// ============================================================
// HELPER - CURRENT MONTH
// ============================================================

function getCurrentMonth() {

    const date = new Date();

    const year =
        date.getFullYear();

    const month =
        String(
            date.getMonth() + 1
        ).padStart(2, "0");

    return `${year}-${month}`;
}


// ============================================================
// HELPER - SALARY MONTH
// ============================================================

function formatSalaryMonth(month) {

    if (!month) {
        return "-";
    }

    const parts =
        month.split("-");

    if (parts.length !== 2) {
        return escapeHtml(month);
    }

    const date =
        new Date(
            Number(parts[0]),
            Number(parts[1]) - 1,
            1
        );

    return date.toLocaleDateString(
        "en-IN",
        {
            month: "long",
            year: "numeric"
        }
    );
}


// ============================================================
// HELPER - CURRENCY
// ============================================================

function formatCurrency(amount) {

    const number =
        Number(amount) || 0;

    return "₹" +
        number.toLocaleString(
            "en-IN",
            {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2
            }
        );
}


// ============================================================
// HELPER - ESCAPE HTML
// ============================================================

function escapeHtml(value) {

    if (value === null || value === undefined) {
        return "";
    }

    return String(value)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}


// ============================================================
// INITIAL LOAD
// ============================================================

applyRolePermissions();

showDashboard();


// ============================================================
// END OF DASHBOARD.JS
// ============================================================

// ==========================================
// CURRENT DATE + FULL YEAR CALENDAR
// ==========================================

document.addEventListener("DOMContentLoaded", () => {

    const dateBox = document.getElementById("dateBox");
    const currentDateFormatted =
        document.getElementById("currentDateFormatted");

    // Show today's date
    const today = new Date();

    const dateText = today.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric"
    });

    if (currentDateFormatted) {
        currentDateFormatted.textContent = dateText;
    }

    // Click date box
    if (dateBox) {
        dateBox.addEventListener("click", () => {
            openPage("calendar");
        });
    }

});

// ==========================================
// CRM FRONTEND MODULES
// Customers, Leads & Follow-ups
// ==========================================

const crmData = {
    customers: [],
    leads: [],
    followups: []
};

// CRM page renderer
// ==========================================
// CRM API CONFIGURATION
// ==========================================

const CRM_API_URL = API_URL;

// ==========================================
// RENDER CRM PAGE
// ==========================================


// ==========================================
// RENDER CRM PAGE - CUSTOMERS, LEADS, FOLLOW-UPS
// ==========================================

async function renderCRMPage(page) {
    const pageContent = document.getElementById("pageContent");

    if (!pageContent) return;

    const configs = {
        customers: {
            title: "Customers",
            endpoint: `${CRM_API_URL}/customers`,
            fields: ["name", "email", "phone", "company"],
            columns: ["Name", "Email", "Phone", "Company"]
        },
        leads: {
            title: "Leads",
            endpoint: `${CRM_API_URL}/leads`,
            fields: ["name", "email", "phone", "company", "status"],
            columns: ["Name", "Email", "Phone", "Company", "Status"]
        },
        followups: {
            title: "Follow-ups",
            endpoint: `${CRM_API_URL}/followups`,
            fields: ["name", "date", "notes", "status"],
            columns: ["Name", "Follow-up Date", "Notes", "Status"]
        }
    };

    const config = configs[page];
    if (!config) return;

    const itemName = {
        customers: "Customer",
        leads: "Lead",
        followups: "Follow-up"
    }[page];

    // ==========================================
    // PAGE HTML
    // ==========================================

    pageContent.innerHTML = `
        <div class="crm-panel">
            <div class="crm-panel-header">
                <div>
                    <h2>${config.title}</h2>
                    <p>Manage your ${config.title.toLowerCase()}.</p>
                </div>

                <button type="button" id="crmAddBtn" class="crm-add-btn">
                    + Add ${itemName}
                </button>
            </div>

            <form id="crmForm" class="crm-form" hidden>

                ${
                    page === "followups"
                    ? `
                        <label>
                            Customer / Lead Name
                            <input name="name" type="text" required>
                        </label>

                        <label>
                            Follow-up Date
                            <input name="date" type="date" required>
                        </label>

                        <label>
                            Notes
                            <textarea name="notes"
                                placeholder="Enter follow-up notes"></textarea>
                        </label>

                        <label>
                            Status
                            <select name="status">
                                <option value="Pending">Pending</option>
                                <option value="Completed">Completed</option>
                            </select>
                        </label>
                    `
                    : `
                        <label>
                            Name
                            <input name="name" type="text" required>
                        </label>

                        <label>
                            Email
                            <input name="email" type="email">
                        </label>

                        <label>
                            Phone
                            <input name="phone" type="tel" required>
                        </label>

                        <label>
                            Company
                            <input name="company" type="text">
                        </label>

                        ${
                            page === "leads"
                            ? `
                                <label>
                                    Status
                                    <select name="status">
                                        <option value="New">New</option>
                                        <option value="Contacted">Contacted</option>
                                        <option value="Qualified">Qualified</option>
                                        <option value="Won">Won</option>
                                        <option value="Lost">Lost</option>
                                    </select>
                                </label>
                            `
                            : ""
                        }
                    `
                }

                <div class="crm-form-actions">
                    <button type="submit" class="crm-add-btn">
                        Save ${itemName}
                    </button>

                    <button type="button" id="crmCancelBtn">
                        Cancel
                    </button>
                </div>
            </form>

            <p id="crmMessage" role="status"></p>

            <div class="crm-table-wrap">
                <table class="crm-table">
                    <thead>
                        <tr>
                            ${config.columns.map(column =>
                                `<th>${column}</th>`
                            ).join("")}
                            <th>Action</th>
                        </tr>
                    </thead>

                    <tbody id="crmTableBody"></tbody>
                </table>
            </div>
        </div>
    `;

    const form = document.getElementById("crmForm");
    const tableBody = document.getElementById("crmTableBody");
    const message = document.getElementById("crmMessage");
    const addButton = document.getElementById("crmAddBtn");
    const cancelButton = document.getElementById("crmCancelBtn");

    const columnCount = config.columns.length + 1;

    addButton.addEventListener("click", () => {
        form.hidden = false;
        message.textContent = "";
    });

    cancelButton.addEventListener("click", () => {
        form.reset();
        form.hidden = true;
        message.textContent = "";
    });

    // ==========================================
    // LOAD RECORDS FROM MONGODB API
    // ==========================================

    async function loadRecords() {
        tableBody.innerHTML = `
            <tr>
                <td colspan="${columnCount}">Loading...</td>
            </tr>
        `;

        try {
            const response = await workspaceFetch(config.endpoint);
            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.message || "Unable to load records"
                );
            }

            const records = Array.isArray(data)
                ? data
                : data.records || data.customers || data.leads || data.followUps || [];

            tableBody.innerHTML = "";

            if (records.length === 0) {
                tableBody.innerHTML = `
                    <tr>
                        <td colspan="${columnCount}">
                            No records found.
                        </td>
                    </tr>
                `;
                return;
            }

            records.forEach(record => {
                const row = document.createElement("tr");

                config.fields.forEach(field => {
                    const cell = document.createElement("td");

                    let value = record[field];

                    if (field === "date" && value) {
                        value = String(value).slice(0, 10);
                    }

                    cell.textContent = value || "-";
                    row.appendChild(cell);
                });

                const actionCell = document.createElement("td");
                const deleteButton = document.createElement("button");

                deleteButton.type = "button";
                deleteButton.textContent = "Delete";

                deleteButton.addEventListener("click", async () => {
                    if (!confirm(`Delete this ${itemName.toLowerCase()}?`)) {
                        return;
                    }

                    deleteButton.disabled = true;

                    try {
                        const deleteResponse = await workspaceFetch(
                            `${config.endpoint}/${record._id}`,
                            { method: "DELETE" }
                        );

                        const result = await deleteResponse.json();

                        if (!deleteResponse.ok) {
                            throw new Error(
                                result.message || "Delete failed"
                            );
                        }

                        message.textContent =
                            `${itemName} deleted successfully.`;

                        await loadRecords();
                    } catch (error) {
                        message.textContent = `Error: ${error.message}`;
                        deleteButton.disabled = false;
                    }
                });

                actionCell.appendChild(deleteButton);
                row.appendChild(actionCell);
                tableBody.appendChild(row);
            });
        } catch (error) {
            tableBody.innerHTML = `
                <tr>
                    <td colspan="${columnCount}">
                        Could not load data: ${error.message}
                    </td>
                </tr>
            `;
        }
    }

    // ==========================================
    // SAVE RECORD TO MONGODB API
    // ==========================================

    form.addEventListener("submit", async event => {
        event.preventDefault();

        const formData = new FormData(form);
        const record = Object.fromEntries(formData.entries());

        message.textContent = "Saving...";

        const saveButton = form.querySelector(
            'button[type="submit"]'
        );
        saveButton.disabled = true;

        try {
            const response = await workspaceFetch(config.endpoint, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(record)
            });

            const result = await response.json();

            if (!response.ok) {
                throw new Error(
                    result.message || `Unable to save ${itemName.toLowerCase()}`
                );
            }

            message.textContent =
                `${itemName} saved successfully.`;

            form.reset();
            form.hidden = true;

            await loadRecords();
        } catch (error) {
            message.textContent = `Error: ${error.message}`;
        } finally {
            saveButton.disabled = false;
        }
    });

    await loadRecords();
}
