# Office ERP System

A web-based ERP for managing employees, attendance, leave requests, tasks, customer relationships, payroll, and payment history from one workspace.

**[Open the live demo](https://sanni-office-erp.onrender.com/dashboard.html?demo=1)**

The demo opens without login and uses fictional records. You can edit sample records, and changes are saved in your current browser. The hosted demo runs independently of the production backend.

## Try the demo

1. Open **Tasks** and click **Edit** on a task.
2. Change its assignee, due date, or priority and save.
3. Set its status to **Completed**.
4. Refresh the page to verify that the update is still there.

You can also explore **Employees**, **Attendance**, **Leave**, **Customers**, **Leads**, **Follow-ups**, **Payroll**, **Reports**, **Payment History**, and **Calendar**.

## Features

| Module | What it does |
| --- | --- |
| Operations dashboard | Shows active employees, today's attendance, pending leave requests, and open tasks |
| Employees and attendance | Maintains employee records and lets admins review or correct attendance |
| Leave management | Handles leave requests, approvals, and rejections |
| Tasks | Assigns work with a due date and priority, and tracks progress |
| CRM | Maintains customer, lead, and follow-up records |
| Payroll and payments | Shows salary records and customer payment history |
| Reports and calendar | Summarizes operations and provides a year calendar |

The backend supports **Admin** and **Employee** accounts. Admins manage office records, and employees can access their own records and update the status of tasks assigned to them.

## Tech stack

- **Frontend** — HTML, CSS, and JavaScript
- **Backend** — Node.js and Express
- **Database** — MongoDB and Mongoose
- **Authentication** — JWT and bcrypt
- **Demo hosting** — Render

## Project structure

```text
Office-ERP-System/
├── Backend/     # Express API, database models, controllers, and authentication
├── Frontend/    # Sign-in, dashboard, calendar, and sample workspace
└── README.md
```

## Run the full app locally

Install Node.js and set up a MongoDB database. In `Backend/.env`, configure these values:

```dotenv
PORT=5000
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_long_random_secret
ADMIN_INITIAL_PASSWORD=your_initial_admin_password
```

Use your own values and keep `.env` out of GitHub. `ADMIN_INITIAL_PASSWORD` creates the initial `ADMIN001` account if it does not already exist.

From the repository root:

```bash
cd Backend
npm ci
npm start
```

Open **http://localhost:5000/index.html** and sign in. For the sample workspace, click **Open demo workspace**.

## Verification

The demo was tested in a browser for task editing, status changes, attendance edits, CRM edits, and persistence after refresh. Backend task permissions, reassignment, and attendance update logic were tested with model stubs. The public demo does not connect to a shared production database.

## Author

**Sanni Kumar** · [GitHub](https://github.com/SANNKUMARSAH) · [Portfolio](https://portfolio-6pgk.vercel.app/)
