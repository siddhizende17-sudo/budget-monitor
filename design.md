# design.md
**UI/UX guidelines and visual design system — AI-Based Budget Utilization Monitoring System**

---

## 1. UI/UX

- Clean, data-dense but uncluttered interface — this is a governance/finance tool, not a consumer app; clarity and trust matter more than flair
- Consistent UX across Dashboard, Budgets, Expenditures, Alerts, Reports, and Admin Panel (same table, card, and chart patterns throughout)
- Role-aware layouts — Admin sees platform-wide navigation and controls; Department Head/Finance Officer see a scoped, simpler view of only their department
- Easy navigation and accessibility — data tables must be sortable/filterable, ARIA labels on icon buttons, sufficient color contrast (critical for a report/audit-facing tool)
- Component reuse — one `<UtilizationCard>`, one `<AlertBadge>`, one `<DataTable>` used consistently across all pages

---

## 2. Color & Theme

A governance/finance identity: institutional, trustworthy, calm — with clear, unambiguous status colors since this system's whole purpose is flagging risk.

| Role | Color | Hex (suggested) |
|---|---|---|
| Primary | Deep Navy Blue | `#1F3A5F` |
| Secondary | Slate Teal | `#3A7373` |
| Accent | Gold (used sparingly, e.g. KPI highlights) | `#C9A24B` |
| Background | Cool Off-White | `#F5F7FA` |
| Surface | White | `#FFFFFF` |
| Text (primary) | Charcoal Navy | `#1E2430` |
| Success (healthy utilization) | `#2E8B57` |
| Warning (under-utilization) | `#E0A93A` |
| Error (overspend/spike) | `#C0392B` |

- **Light & dark theme support:** dark mode background `#12161F`, surface `#1B212D`, text `#E7EAF0`; status colors (green/amber/red) stay consistent for immediate recognizability in either mode.
- **Alert severity colors:** Low = Warning amber, Medium = Orange, High/Critical = Error red — always paired with a text label, never color alone (accessibility requirement).

---

## 3. Fonts & Typography

- **Primary font family:** Inter or Roboto (Angular Material default pairs well with Roboto) — highly legible for tabular financial data
- **Heading styles:** H1 24–26px SemiBold, H2 19–20px SemiBold, H3 16px Medium
- **Body/table text:** 14px Regular, 1.4 line-height — slightly tighter than a consumer app since dashboards are data-dense
- **Numeric data:** use a tabular-figure font variant or monospaced numerals in tables so amounts align visually in columns
- **Font weights:** Regular (400), Medium (500), SemiBold (600) — Bold reserved for critical alert values and KPI headline numbers

---

## 4. Memory (UI Preferences)

Persisted per-user:
- Theme mode (light/dark)
- Last-viewed department filter (for Admin) or default scoped view (for Department Head/Finance Officer)
- Dashboard chart preferences (e.g., which chart type is expanded)
- Table column sort/filter state per page

---

## Notes for Implementation
- Register the palette above as Angular Material theme variables (a custom theme, not a stock Material palette) so status colors stay consistent app-wide.
- Every chart (bar/pie/trend) needs a visible legend and axis labels — this is a compliance/audit tool, ambiguous charts undermine trust.
- Currency values should always display with the appropriate symbol and consistent decimal formatting across the entire app.
