# phases.doc.md
**Breakdown of the AI-Based Budget Utilization Monitoring System into manageable build phases**

---

## PHASE 1: Login & Authentication
- Secure login and authentication (JWT-based)
- Role-based access setup: Finance Officer, Department Head, Admin
- Department mapping to users
- Route guards on the Angular side matching backend role checks

**Exit criteria:** each role can log in and is routed to a role-appropriate view; unauthorized routes/endpoints are blocked both client- and server-side.

---

## PHASE 2: Dashboard
- Dashboard layout per role (Admin sees platform-wide view, Department Head/Finance Officer see their department)
- Overview cards/stats (total allocated, total spent, utilization %, open alerts)
- Navigation setup across the required 6–7 pages (Login, Dashboard, Budgets, Expenditures, Alerts, Reports, Admin Panel)
- Basic chart placeholders wired to real (if minimal) data

**Exit criteria:** each role lands on a working, role-scoped dashboard shell with live counts, not static mockups.

---

## PHASE 3: CRUD Operations
- **Budgets:** create annual/quarterly allocations, assign to departments/projects, modify/update, list & detail views
- **Expenditures:** record transactions against a budget, upload supporting documentation, categorize expenses, list & detail views, search/filter by department/category/date
- Form validation on all budget and expenditure forms (frontend Reactive Forms + backend validation)
- Utilization percentage calculated and displayed live per budget

**Exit criteria:** budgets and expenditures support full CRUD with validation; utilization % is calculated correctly and visible per department/budget.

---

## PHASE 4: Additional Features
- **Monitoring & Detection Engine:** implement under-utilization detection, overspending/deviation detection, and spending-spike detection per the rules in `architecture.md`
- **Alerts & Reporting:** automated alert generation, dashboard visualizations (bar/pie/trend charts), department-wise financial summaries, downloadable PDF/CSV reports
- **Admin Features:** configure threshold rules, manage departments/users, view audit logs for financial changes

**Exit criteria:** the detection engine correctly flags all three anomaly types against realistic test data; dashboards visualize utilization and alerts; admins can adjust thresholds and review audit logs.

---

## PHASE 5: Testing & Quality Assurance
- Unit testing (utilization calculation, each anomaly-detection rule, RBAC middleware)
- Integration testing (full flow: login → budget creation → expenditure entry → alert generation → dashboard/report reflects it correctly)
- Bug fixing pass across Phases 1–4
- Performance testing (fast dashboard loading, per PRD's non-functional requirements)
- Replace any placeholder data with realistic budget/expenditure figures modeled on publicly available reports before final testing

**Exit criteria:** financial calculations are validated and accurate, RBAC is verified for every role/endpoint combination, and the app performs well under realistic data.

---

## PHASE 6: Deployment & Maintenance
- Deployment to a live cloud environment (AWS/Azure/Render/Vercel) — a live deployed link is a mandatory deliverable
- Monitoring of system availability/uptime post-launch
- Bug fixes & improvements post-launch
- Future enhancements backlog: advanced AI-based predictive forecasting, treasury/ERP system integration, mobile dashboard access, ML-based anomaly detection improvements

**Exit criteria:** the application is live at a public URL, fully functional, tested, and documented — ready for final evaluation.

---

### Build Order Notes
- Phases are sequential; the Monitoring & Detection Engine (Phase 4) depends on stable Budget/Expenditure CRUD (Phase 3) — do not build detection logic against an unstable data model.
- Every phase, on completion, must update `memory.md` with what was built, decisions made (especially any threshold values chosen), and what's next.
- Nothing from "Out of Scope (Phase 1)" — treasury/banking integration, predictive forecasting models, mobile app — should appear in any phase here.
