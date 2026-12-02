/* Fictional, browser-local data for the browser demo. */
const officeDemo = (() => {
    function day(offset) {
        const value = new Date();
        value.setDate(value.getDate() + offset);
        return value.toISOString();
    }

    const employees = [
        { _id: "demo-1", employeeId: "EMP-104", name: "Aanya Mehta", department: "Operations", designation: "Operations Lead" },
        { _id: "demo-2", employeeId: "EMP-105", name: "Rohan Iyer", department: "Finance", designation: "Finance Associate" },
        { _id: "demo-3", employeeId: "EMP-106", name: "Meera Das", department: "Customer Success", designation: "Account Manager" },
        { _id: "demo-4", employeeId: "EMP-107", name: "Kabir Roy", department: "Engineering", designation: "Developer" },
        { _id: "demo-5", employeeId: "EMP-108", name: "Zoya Shah", department: "Operations", designation: "Office Coordinator" },
        { _id: "demo-6", employeeId: "EMP-109", name: "Neel Sethi", department: "Finance", designation: "Finance Analyst" }
    ].map((employee, index) => ({
        ...employee, status: "Active", role: "Employee", email: `employee${index + 1}@example.com`, phone: ""
    }));

    const attendance = [0, -1].flatMap(offset => employees.map((employee, index) => ({
        _id: `attendance-${offset}-${index}`, employeeId: employee.employeeId, date: day(offset),
        status: index === 5 ? "Leave" : "Present"
    })));

    const defaults = {
        employees,
        attendance,
        leaves: [
            { _id: "leave-1", employeeId: "EMP-109", leaveType: "Casual Leave", fromDate: day(2), toDate: day(3), reason: "Personal appointment", status: "Pending" },
            { _id: "leave-2", employeeId: "EMP-105", leaveType: "Earned Leave", fromDate: day(5), toDate: day(7), reason: "Annual leave", status: "Pending" },
            { _id: "leave-3", employeeId: "EMP-106", leaveType: "Sick Leave", fromDate: day(-1), toDate: day(-1), reason: "Sick leave", status: "Approved" }
        ],
        tasks: [
            { _id: "task-1", title: "Approve onboarding checklist", description: "Confirm access and equipment for the new team member.", assignedTo: "EMP-104", dueDate: day(0), priority: "High", status: "Pending" },
            { _id: "task-2", title: "Reconcile client invoices", description: "Match last week’s receipts against invoices.", assignedTo: "EMP-105", dueDate: day(1), priority: "High", status: "In Progress" },
            { _id: "task-3", title: "Prepare account review", description: "Summarise open requests for the next client call.", assignedTo: "EMP-106", dueDate: day(3), priority: "Medium", status: "Pending" },
            { _id: "task-4", title: "Update department roster", description: "Share the revised team roster.", assignedTo: "EMP-108", dueDate: day(-1), priority: "Low", status: "Completed" }
        ],
        payroll: employees.slice(0, 3).map((employee, index) => ({
            _id: `payroll-${index}`, employeeId: employee.employeeId, employeeName: employee.name, month: day(0).slice(0, 7),
            basicSalary: 46000 + index * 2500, allowances: 4000, deductions: 1500,
            netSalary: 48500 + index * 2500, paymentStatus: index === 0 ? "Pending" : "Paid"
        })),
        customers: [
            { _id: "customer-1", name: "Tara Bose", company: "Pinebridge Studio", email: "tara@example.com", phone: "—" },
            { _id: "customer-2", name: "Dev Sen", company: "Kite & Finch", email: "dev@example.com", phone: "—" }
        ],
        leads: [
            { _id: "lead-1", name: "Samira Khan", company: "Orchard Labs", email: "samira@example.com", phone: "—", status: "Qualified" }
        ],
        followups: [
            { _id: "followup-1", name: "Orchard Labs", date: day(2), notes: "Review workspace requirements.", status: "Pending" }
        ],
        payments: [
            { _id: "payment-1", customerName: "Pinebridge Studio", description: "Office setup deposit", amount: 18000, status: "Paid", createdAt: day(-1) },
            { _id: "payment-2", customerName: "Kite & Finch", description: "Monthly service invoice", amount: 12500, status: "Pending", createdAt: day(0) },
            { _id: "payment-3", customerName: "Orchard Labs", description: "Implementation milestone", amount: 24000, status: "Paid", createdAt: day(-4) }
        ]
    };

    const storageKey = "office-erp-demo-v1";
    const rawResources = ["customers", "leads", "followups", "payments"];
    const editableResources = ["employees", "attendance", "leaves", "tasks", "payroll", "customers", "leads", "followups"];
    let records = defaults;
    try {
        const previous = JSON.parse(localStorage.getItem(storageKey));
        if (previous && Object.keys(defaults).every(key => Array.isArray(previous[key]))) records = previous;
    } catch { /* The sample workspace can still start. */ }

    function response(data, status = 200) {
        return new Response(JSON.stringify(data), { status, headers: { "Content-Type": "application/json" } });
    }

    function request(url, options) {
        const method = (options.method || "GET").toUpperCase();
        const [, resource, id, extra] = new URL(url, location.href).pathname.split("/").slice(1);
        if (extra || !Object.hasOwn(records, resource)) return response({ message: "This action is unavailable in the demo." }, 404);
        const data = records[resource];
        if (method === "GET" && !id) return response(rawResources.includes(resource) ? data : { success: true, data });
        if (!editableResources.includes(resource)) return response({ message: "This register is read-only." }, 403);
        const index = data.findIndex(row => row._id === id);
        if (id && index < 0) return response({ message: "Record not found." }, 404);
        const next = structuredClone(records);
        try {
            if (method === "DELETE" && id) {
                next[resource].splice(index, 1);
            } else if ((method === "POST" && !id) || (method === "PUT" && id)) {
                const updates = JSON.parse(options.body || "{}");
                delete updates.password;
                delete updates._id;
                if (resource === "tasks" && updates.assignedTo) {
                    updates.assignedTo = updates.assignedTo.trim().toUpperCase();
                    if (!records.employees.some(employee => employee.employeeId === updates.assignedTo && employee.status === "Active")) {
                        return response({ message: "Select an active employee." }, 400);
                    }
                }
                const record = { ...(id ? data[index] : {}), ...updates, _id: id || crypto.randomUUID() };
                if (!id && resource === "leaves") record.status = "Pending";
                if (!id && resource === "tasks") record.status = "Pending";
                if (id) next[resource][index] = record;
                else next[resource].unshift(record);
            } else {
                return response({ message: "This action is unavailable in the demo." }, 405);
            }
            localStorage.setItem(storageKey, JSON.stringify(next));
            records = next;
            return response({ success: true, message: "Demo changes saved." });
        } catch {
            return response({ message: "Changes could not be saved in this browser." }, 400);
        }
    }

    return { request };
})();
