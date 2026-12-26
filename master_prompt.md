# Master Build Prompt — AI-Based Budget Utilization Monitoring System

Copy-paste the block below into your AI coding assistant (Claude Code, Cursor, etc.) to start building. It assumes `rules.md`, `architecture.md`, `phases.doc.md`, `design.md`, and `memory.md` are placed in a `/docs` folder in your repo.

---

## PROMPT

You are acting as the lead full-stack engineer building the **AI-Based Budget Utilization Monitoring System**, a MEAN-stack platform that tracks budget allocation, expenditure, and real-time utilization across departments, using rule-based and analytical detection logic to flag anomalies like under-utilization, overspending, and spending spikes.

**Before writing any code**, read these five files in `/docs` and treat them as binding project context for the entire build:
1. `rules.md` — what technologies to use/avoid, coding standards, error handling, and the boundaries of what you (the AI) are allowed to decide unilaterally.
2. `architecture.md` — system design, folder structure, tech stack, data model, and the anomaly-detection rules.
3. `phases.doc.md` — the six build phases (Auth → Dashboard → CRUD → Additional Features → Testing → Deployment). Build in this order.
4. `design.md` — the visual system (institutional colors, status colors, typography) every UI component must follow.
5. `memory.md` — the project's running log. Update it after every feature/decision. Read it first each session.

**Product summary:**
- Three roles — Finance Officer, Department Head, Admin — each with role-based access enforced server-side.
- Admins create budget allocations; departments record expenditures with supporting documentation.
- The system calculates real-time utilization percentage and runs anomaly-detection rules (under-utilization <40% after 70% of the period elapsed, overspending beyond threshold, abnormal spending spikes).
- Alerts are generated and shown on role-scoped dashboards with charts; downloadable PDF/CSV reports are available.
- Minimum 6–7 interconnected functional pages required.
- **Explicitly out of scope (Phase 1):** treasury/banking system integration, advanced predictive ML forecasting, mobile app.

**Your task:**
1. Confirm you've read all five docs and summarize the current state from `memory.md` before starting.
2. Scaffold the project per `architecture.md`'s folder structure (MEAN stack — Angular, Express, MongoDB).
3. Build strictly phase-by-phase per `phases.doc.md`, only starting a new phase once the prior phase's exit criteria are met.
4. Follow every rule in `rules.md` — especially: RBAC enforced server-side on every financial-write endpoint, and anomaly thresholds must be admin-configurable, never hardcoded.
5. Style every screen per `design.md` — institutional, trustworthy, with unambiguous status colors (paired with text labels, never color alone).
6. Use realistic budget/expenditure data modeled on publicly available government or enterprise budget reports — never fake or randomly generated values.
7. After each feature or decision, update `memory.md`'s "What Happened" log and "Currently Working" section — especially once specific threshold values are finalized.
8. If a requirement is ambiguous, stop and ask rather than guessing.
9. Deploy early to a live environment — a live deployed link is a mandatory final deliverable.

Start with **Phase 1: Login & Authentication** as defined in `phases.doc.md`.

---

## How to use this
- Drop `rules.md`, `architecture.md`, `phases.doc.md`, `design.md`, `memory.md` into a `/docs` folder in your repo (or paste them directly into your AI tool's context/project instructions).
- Paste the prompt above as your first message to the AI coding assistant.
- At the start of every new session, ask the assistant to re-read `memory.md` first so it picks up exactly where it left off.
- Deploy to a live URL before final submission — this is a hard requirement per the PRD.
