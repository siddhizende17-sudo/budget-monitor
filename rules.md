# rules.md
**Project rules, standards, and guidelines — AI-Based Budget Utilization Monitoring System**

---

## 1. What to Use

**Frontend**
- Angular (MEAN stack requirement — do not substitute React/Vue)
- HTML5, CSS3, TypeScript
- Angular Material for dashboard components (tables, charts wrappers, forms) — consistent, accessible, fast to build with
- Chart.js (via `ng2-charts`) or ngx-charts for bar/pie/trend visualizations
- Reactive Forms (not Template-driven) for all budget/expenditure entry forms, with built-in validators

**Backend**
- Node.js with Express.js
- REST API architecture (`/api/v1/...`)
- JWT for authentication, role claims embedded in the token payload (Finance Officer / Department Head / Admin)
- A dedicated **monitoring/detection engine module** (scheduled job or triggered-on-write) that recalculates utilization % and runs threshold checks — kept separate from CRUD controllers

**Database**
- MongoDB (mandatory per MEAN stack)
- Mongoose as the ODM
- Indexes on `departmentId`, `budgetId`, `financialYear`, and `date` fields used by the monitoring engine and reports

**Reporting / Export**
- `pdfkit` or `puppeteer` for PDF report generation
- `json2csv` or similar for CSV export
- Cloud storage (S3/Cloudinary) or local disk storage for uploaded supporting documentation, with strict file-type validation (PDF/image only)

**Infra / Deployment**
- Cloud hosting: AWS / Azure / Render / Vercel
- `.env` for all secrets and DB connection strings — never committed
- A live deployed link is a hard deliverable

---

## 2. What to Avoid

- ❌ No non-MEAN frontend framework — Angular only, per the PRD's explicit stack requirement
- ❌ No integration with national treasury systems or direct banking systems (Phase 1 out of scope)
- ❌ No advanced predictive forecasting models (e.g., ARIMA/ML forecasting) in Phase 1 — rule-based and analytical anomaly detection only, with AI enhancement clearly optional/future
- ❌ No native mobile application work
- ❌ No fake, randomly generated, or placeholder budget/expenditure data — use realistic figures based on publicly available budget/governance report patterns
- ❌ No skipping role-based access checks on any financial-write endpoint (create/modify budget, record expenditure) — RBAC must be enforced server-side, not just hidden in the UI
- ❌ No storing unvalidated file uploads (supporting documentation) without type/size checks
- ❌ No hardcoded threshold values for anomaly detection — thresholds must be admin-configurable, per the PRD's Admin Features

---

## 3. Libraries & Dependencies

| Purpose | Library | Notes |
|---|---|---|
| Auth | `jsonwebtoken`, `bcrypt` | Role claims in JWT payload |
| Validation | `class-validator`/`joi` (backend), Angular Reactive Forms validators (frontend) | Financial inputs must be strictly numeric/range-validated |
| Charts | `ng2-charts` / `ngx-charts` | Bar, pie, and trend-line charts for dashboards |
| Scheduling | `node-cron` | Periodic utilization recalculation / anomaly sweep |
| PDF/CSV export | `pdfkit`, `json2csv` | Downloadable reports per PRD |
| File upload | `multer` | Supporting documentation uploads |
| Testing | `jasmine`/`karma` (Angular default), `jest`, `supertest` (backend) | Required before final deployed submission |
| Linting | `eslint`, `prettier`, Angular's built-in `ng lint` | Enforced via pre-commit hook |

---

## 4. Error Handling

- Consistent API error envelope: `{ "success": false, "message": "...", "code": "BUDGET_NOT_FOUND" }`
- Centralized Express error middleware — no per-route custom formatting
- Financial calculation errors (e.g., division by zero when allocated amount is 0) are caught explicitly and return a clear message, never a raw exception
- Every expenditure/budget write is validated server-side even if the Angular form already validated it — never trust client input for financial data
- Failed anomaly-detection runs are logged (via the audit log) rather than silently skipped, since a missed detection cycle has real governance consequences
- Frontend: dashboards show a clear loading/error state rather than a blank chart when data fails to load

---

## 5. Boundaries of AI (Coding Assistant Scope)

- Build only what's in Scope for Phase 1 — no treasury/banking integration, no predictive ML forecasting, no mobile app, even if they seem like natural extensions.
- Do not weaken or bypass role-based access control anywhere, including "for testing convenience" — RBAC must be strictly implemented per the PRD's explicit requirement.
- Do not alter the anomaly-detection threshold logic (e.g., the <40% utilization after 70% of time elapsed rule) without flagging the change and updating `architecture.md`.
- Do not fabricate sample budget/expenditure data — use realistic values modeled on publicly available government/enterprise budget reports, and say so if asked to seed data.
- Do not change the data model (Budget, Expenditure, Alert, User) without first updating `architecture.md`.
- Update `memory.md` after every completed feature or decision.

---

## 6. General Rules

- **Code style & formatting:** Prettier + ESLint/Angular lint, 2-space indent, single quotes.
- **Naming conventions:** `camelCase` for variables/functions/TS properties, `PascalCase` for Angular components/classes/interfaces, `kebab-case` for file/folder and component selector names, `UPPER_SNAKE_CASE` for env vars/constants.
- **Commit message guidelines:** Conventional Commits (`feat:`, `fix:`, `chore:`, `docs:`, `refactor:`, `test:`), e.g. `feat(monitoring): add under-utilization detection rule`.
- **Security & data privacy:** hash passwords, enforce RBAC server-side on every endpoint, encrypt sensitive fields at rest where applicable, audit-log every financial change (who changed what budget/expenditure and when), HTTPS only in production.
- **Performance & scalability:** paginate expenditure/audit-log lists, index MongoDB fields used in utilization queries, cache dashboard aggregates briefly rather than recomputing on every page load.
- **Documentation & comments:** JSDoc on exported functions; the anomaly-detection rules must be commented with the exact business logic (thresholds, formulas) since they encode governance-critical decisions.
- **Testing rules:** the utilization calculation and anomaly-detection engine require dedicated unit tests with edge cases (zero allocation, exactly-at-threshold values, negative/invalid input); RBAC must be covered by tests verifying each role can/cannot access each endpoint.
- **Other rules:** minimum 6–7 interconnected functional pages must be implemented (per PRD); a live deployed link is mandatory — no local-only submission; all financial calculations must be validated against manual spot-checks before submission.
