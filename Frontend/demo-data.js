/* Fictional, read-only data for the browser demo. */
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

    const records = {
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

    function request(url, options) {
        const method = (options.method || "GET").toUpperCase();
        const [, resource, extra] = new URL(url).pathname.split("/").slice(1);
        const headers = { "Content-Type": "application/json" };
        if (method !== "GET") {
            return new Response(JSON.stringify({ message: "This sample workspace is read-only." }), { status: 403, headers });
        }
        if (extra || !Object.hasOwn(records, resource)) {
            return new Response(JSON.stringify({ message: "This endpoint is unavailable in the demo." }), { status: 404, headers });
        }
        const data = records[resource];
        const raw = ["customers", "leads", "followups", "payments"].includes(resource);
        return new Response(JSON.stringify(raw ? data : { success: true, data }), { headers });
    }

    return { request };
})();
