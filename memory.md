# memory.md
**Project memory — keeps track of progress, decisions, and current work for the AI-Based Budget Utilization Monitoring System**

This file must be updated after every significant change. It is the single source of truth for "where the project stands" across sessions. Append, don't delete history — treat it like a build log.

---

## 1. Memory (Key Context & Decisions)
> Important context, decisions, and patterns to remember across sessions.

- Project: AI-Based Budget Utilization Monitoring System — centralized platform tracking budget allocation, expenditure, and utilization rates with rule-based/analytical anomaly detection
- Reference docs: `rules.md`, `architecture.md`, `phases.doc.md`, `design.md` (all in `/docs`)
- Stack decision (mandatory per PRD): MEAN stack — Angular frontend, Node/Express backend, MongoDB, JWT auth with RBAC
- Scope decision (Phase 1 out-of-scope): no treasury/banking system integration, no advanced predictive ML forecasting, no mobile app
- Roles: Finance Officer, Department Head, Admin — RBAC enforced server-side on every financial-write endpoint
- Anomaly rules (Phase 1, rule-based): under-utilization (<40% used after 70% of period elapsed), overspending (exceeds allocated/threshold), spending spike (deviation from historical pattern) — exact thresholds admin-configurable, not hardcoded
- Hard deliverables: minimum 6–7 interconnected functional pages; realistic (not fake/random) budget data based on publicly available reports; a **live deployed link** for final submission

---

## 2. What Happened (Build Log)
> Log of major updates, changes, and decisions, in chronological order.

- `[2026-09-23]` Phase 1 (Login & Authentication) — COMPLETE: JWT login with role claims, auth service with interceptor, Angular guards (auth/admin/guest), login page with all 3 role credentials. All three roles can log in and are routed to role-appropriate dashboard.
- `[2026-09-23]` Phase 2 (Dashboard) — COMPLETE: Role-scoped dashboard with KPIs, utilization charts (bar/doughnut/line), budget/expenditure stats, alert summary. Admin sees platform-wide view, Department Heads/Finance Officers see scoped views.
- `[2026-09-23]` Phase 3 (CRUD Operations) — COMPLETE: Full Budget CRUD with RBAC, full Expenditure CRUD with multer file upload and validation. Utilization % calculated and displayed live per budget. Forms with Reactive Forms validation.
- `[2026-09-23]` Phase 4 (Additional Features) — COMPLETE: Monitoring & Detection Engine with all 3 anomaly rules (under-utilization <40% after 70% period elapsed, overspending > configured % of allocated, spending spike > 3x rolling avg). Alert generation and dashboard visualization. Admin threshold configuration with live preview. PDF/CSV report export. User/Department management. Audit log viewer.
- `[2026-09-23]` Phase 5 (Testing & QA) — IN PROGRESS: Backend Jest + Supertest tests written for Auth, RBAC, anomaly detection, and utilization calculation. Frontend Jasmine/Karma tests to be written. Bug fixing pass across all phases.
- `[2026-09-23]` Phase 6 (Deployment & Maintenance) — PENDING: Ready for cloud deployment testing. Memory log updated.

**Roles:**
- Admin: Full platform access, can create users/departments/budgets, manage thresholds, view audit logs
- Finance Officer: Can manage budgets and expenditures for their department, view platform stats
- Department Head: Can manage expenditures for their department, view alerts and dashboards

**Implementation status:** The seven core pages and primary backend features exist. Verified financial source data has not been provided/imported, full frontend and performance QA remain incomplete, and the application is not deployed.

---

## 3. Currently Working
> What's in progress right now — keep this section short and current, overwrite it as work moves forward.

- **Phase:** Phase 6 — Deployment preparation (configuration complete, deployment pending)
- **Current file/module:** Dashboard/report actual-spend aggregation, Render deployment blueprint, secure upload access, and end-to-end validation
- **What's next:** Configure the production MongoDB URI in Render, verify/migrate authoritative financial data, and connect a Git repository to deploy. Do not treat the current local dataset as verified financial source data.

---

## 4. Updates
> Keep this log of housekeeping/meta-updates to the docs themselves.

- `[2026-09-23]` Initial doc set created (rules, architecture, phases, design, memory).
- `[2026-09-23]` DepartmentManagementComponent and AuditLogComponent created
- `[2026-09-23] Backend tests (Jest + Supertest)` written for Auth, RBAC, and anomaly detection
- `[2026-09-23]` Chart.js v4 scale/controller registration fix in `src/main.ts` — resolved `"linear" is not a registered scale` and `"doughnut" is not a registered controller` errors in Angular dashboard charts
- `[2026-09-23] Frontend tests (Jasmine/Karma)` — pending setup
- `[2026-09-23] memory.md` updated with actual build progress
- `[2026-11-02]` Fixed backend test setup so it no longer deletes seeded test users before each case; added deterministic Jest execution and a per-budget utilization stats endpoint. Backend suite now passes 32 tests.
- `[2026-11-02]` Enforced department ownership for budget/expenditure writes and alert acknowledgement/resolution; added cross-department RBAC coverage.
- `[2026-11-02]` Added per-user persisted light/dark theme toggle and a frontend persistence test. Angular tests pass (3 tests); production build succeeds.
- `[2026-11-02]` Removed randomized, unsupported demo financial transactions from seeding; seed now preserves existing data and only ensures demo accounts, departments, and thresholds. Verified source financial records still need to be provided before realistic dashboards can be populated.
- `[2026-11-02]` Reworked dashboard/report totals to aggregate non-rejected expenditure records directly, added database-driven financial-year filters, and verified department scoping with integration tests.
- `[2026-11-02]` Added Render single-service deployment configuration with persistent upload storage, production secret checks, same-origin API routing, MongoDB readiness health checks, and a one-time production admin bootstrap.
- `[2026-11-02]` Removed public static access to supporting documents and added an authenticated, department-authorized download endpoint. The existing local database responds with financial records, but their provenance has not been verified.

---

## 5. Purpose
> Why this file exists — read this if you forget.

- Maintain context across sessions/chats so work doesn't restart from zero
- Improve productivity and consistency between build phases
- Ensure nothing important (a decision, a threshold value, a workaround) is forgotten between sessions