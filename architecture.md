# architecture.md
**High-level design and structure — AI-Based Budget Utilization Monitoring System**

---

## 1. Architecture Overview

A MEAN-stack client-server web application with a dedicated monitoring/detection engine sitting alongside standard CRUD.

```
┌─────────────────────┐        HTTPS/REST         ┌──────────────────────┐
│   Angular Frontend   │ ────────────────────────▶ │  Express.js Backend  │
│ (Dashboards, Forms)  │ ◀──────────────────────── │   (Node.js REST API) │
└─────────────────────┘                             └──────────┬───────────┘
                                                                 │
                          ┌─────────────────────────────────────┼───────────────┐
                          ▼                                     ▼                ▼
                 ┌────────────────┐                  ┌──────────────────┐ ┌──────────────┐
                 │    MongoDB      │                  │ Monitoring &      │ │  Reporting    │
                 │ (Budgets, Exp., │                  │ Anomaly Detection  │ │ (PDF/CSV, S3  │
                 │ Users, Alerts)  │                  │ Engine (cron job)  │ │ for docs)     │
                 └────────────────┘                  └──────────────────┘ └──────────────┘
```

**Core components:**
- **Frontend (Angular):** role-aware dashboards (Admin, Finance Officer, Department Head), budget entry forms, expenditure entry forms, alert views, downloadable reports.
- **Backend (Express):** REST endpoints grouped by resource (`/users`, `/budgets`, `/expenditures`, `/alerts`, `/reports`, `/admin`), with RBAC middleware gating every write.
- **Monitoring/Detection Engine:** a scheduled job (`node-cron`) plus on-write triggers that recalculate utilization %, check under-utilization/overspending/spike rules, and write Alert records.
- **Database:** Users, Departments, Budgets, Expenditures, Alerts, Audit Logs.
- **Reporting:** generates PDF/CSV exports of department-wise financial summaries on demand.

**How they interact:**
1. Admin/Finance Officer logs in → JWT (with embedded role + departmentId) issued → attached to all API calls.
2. Admin creates a budget allocation (financial year, department, amount) → stored in `Budgets`.
3. Department Head/Finance Officer records expenditure transactions against a budget, optionally uploading supporting documentation.
4. On each expenditure write (and on a periodic cron sweep), the Monitoring Engine recalculates `utilizationPercentage = totalSpent / allocatedAmount` and evaluates rule-based checks:
   - **Under-utilization:** e.g., `<40% used after 70% of the financial period elapsed`
   - **Overspending:** expenditure exceeds allocated amount or an admin-configured threshold
   - **Spending spike:** a transaction or short-window total deviates significantly from the department's historical spending pattern
5. Any triggered rule creates an `Alert` record and (Phase 4) notifies relevant roles.
6. Dashboards query aggregated utilization/alert data to render charts (bar/pie/trend) and department-wise summaries.
7. Every financial create/update/delete is written to an `AuditLog` entry (who, what, when, before/after values).

---

## 2. Folder & File Structure

```
budget-monitor/
├── client/                        # Angular frontend
│   ├── src/app/
│   │   ├── auth/                   # Login, role guards
│   │   ├── dashboard/              # Admin / Dept Head / Finance Officer dashboards
│   │   ├── budgets/                # Budget list, create/edit forms
│   │   ├── expenditures/           # Expenditure entry, list, document upload
│   │   ├── alerts/                 # Alert list, severity badges
│   │   ├── reports/                # PDF/CSV export views
│   │   ├── admin/                  # Threshold config, user/department management, audit log viewer
│   │   ├── shared/                 # Charts, tables, cards, guards, interceptors
│   │   └── core/                   # apiClient (HttpClient service), auth service
│
├── server/                        # Express backend
│   ├── src/
│   │   ├── routes/                # users, budgets, expenditures, alerts, reports, admin
│   │   ├── controllers/
│   │   ├── models/                # User, Department, Budget, Expenditure, Alert, AuditLog
│   │   ├── middleware/              # auth.js, roleCheck.js, errorHandler.js, auditLogger.js
│   │   ├── services/                # monitoring.service.js, anomalyDetection.service.js, report.service.js
│   │   ├── jobs/                    # cron.js (scheduled utilization sweep)
│   │   └── app.js
│   ├── tests/
│   └── server.js
│
├── docs/
│   ├── rules.md
│   ├── architecture.md
│   ├── phases.doc.md
│   ├── design.md
│   └── memory.md
│
└── README.md
```

---

## 3. Tech Stack

| Layer | Technology |
|---|---|
| Frontend | Angular, TypeScript, HTML5/CSS3, Angular Material |
| Backend | Node.js, Express.js |
| Database | MongoDB |
| Charts | ng2-charts / ngx-charts |
| Auth | JWT + bcrypt, role-based access control |
| Reporting | pdfkit / json2csv |
| Deployment | AWS / Azure / Render / Vercel |
| Testing | Jasmine/Karma (Angular), Jest, Supertest (backend) |

### Data Model (Core Entities)
- **User** — userId, name, role (Finance Officer / Department Head / Admin), departmentId, credentials
- **Department** — departmentId, name
- **Budget** — budgetId, financialYear, department, allocatedAmount, allocationDate
- **Expenditure** — transactionId, budgetId, amountSpent, expenseCategory, date, supportingDocumentRef
- **Alert** — alertId, departmentId, alertType (Under-utilization / Overspending / Spike), severityLevel, timestamp
- **AuditLog** — action, entity, entityId, performedBy, before/after snapshot, timestamp

### Anomaly Detection Rules (Phase 1 — rule-based/analytical)
- **Under-utilization:** `utilization% < 40` when `elapsedTime% >= 70` of the financial period
- **Overspending:** `totalSpent > allocatedAmount` (or admin-configured threshold below 100%)
- **Spending spike:** a transaction or rolling-window total exceeds a configurable multiple of the department's average transaction/period spend
- All threshold values are stored in an admin-configurable `ThresholdConfig` collection/document, never hardcoded
