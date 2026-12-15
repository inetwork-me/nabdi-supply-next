# DS changes mirrored in code

When the design chat changes a Nabdi DS component, make the same change in code, log it here, and re-screenshot the affected routes.

| Date | Figma set | Change | Code file |
|---|---|---|---|
| 2026-12-15 | Date Field (no Figma change) | v1.2 guided tours, attribute only: the trigger carries `data-placeholder` while no date is picked, so a tour step can tell an empty date from a picked one | src/components/nabdi/date-field.jsx |
| 2026-12-15 | Page Header, Responsive Select, Responsive Menu, Data Table, Dashboard Header (no Figma change) | v1.2 guided tours, attributes only (no look change): action objects take `tour` → `data-tour` on both copies of the button; ResponsiveSelect takes `data-tour` (both variants) and its mobile trigger carries `data-placeholder` while empty; menu items take `tour`; DataTable `rowTour(row, i)` → `data-tour` on the row and the mobile card; DashboardHeader `menuItems` after Help (account menu «جولة سريعة») | src/components/nabdi/page-header.jsx, responsive-select.jsx, responsive-dialog.jsx, data-table.jsx, dashboard-header.jsx |
| 2026-12-14 | Page Header 42:240 (Supply «Tabs row» / «Page actions» / «Greeting») | Compact page top: no visible title/description (sr-only h1 = last crumb); tabs at the start + «Page actions» at the end on one row (extra · Outline secondary · primary; primary rightmost in AR, last in EN); no tabs → actions-only row at the end; <lg = extra + round primary Icon Button in the same row; Dashboard-only one-line greeting (type-title + type-body-sm muted Hijri date) | src/components/nabdi/page-header.jsx, src/components/ds-showcase/b-data.jsx |
| 2026-12-10 | Chart Card 32:401 | Plot fills the card width; area fill = chart-1 at 15% opacity | src/components/nabdi/chart-card.jsx |
| 2026-12-10 | Chart Card 32:401 (Supply) | Card spacer hidden, cards hug at equal height (384 at 1440/768) | src/components/nabdi/chart-card.jsx |
| 2026-12-10 | Supply Sidebar 5:2757 / Rail 5:3821 | Header = Nabdi tile (logo on dark) → provider tile 32 + name/branch (truncate) → Collapse (sidebar-left); no "Powered by" row; rail stacks the three; header's own Toggle sidebar hidden | src/components/supply/supply-sidebar.jsx, supply-rail.jsx, src/components/nabdi/dashboard-header.jsx |
| 2026-12-10 | Tabs 12:237 | Segmented = glass track (white 55% + blur + white 80% border + 8% shadow), active white 92% + primary label; Tab 4 added (max 4) | src/components/ui/tabs.jsx |
| 2026-12-10 | Help Bar 100:2256 | Glass, white 85% tint, Nouf orb only | src/components/nabdi/help-bar.jsx |
| 2026-12-09 | Input / Input Group / Select / Date Field / Textarea / Field | Size xl (48, text 16, icons 20, px-4, rounded-lg) | src/components/ui/input.jsx … |
