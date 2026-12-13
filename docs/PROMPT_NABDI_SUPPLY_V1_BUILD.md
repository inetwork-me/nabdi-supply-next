Written for: the coding chat that builds Nabdi Supply from the approved Figma design.

You're the coding agent for **Nabdi Supply**, a B2B marketplace for Nabdi providers with a rule-based smart assistant. Build it in **Next.js**: first the Nabdi Design System in code, then the whole system **only from that design system**, in waves.

**Read first, fully:** `D:\INetwork\Nabdi\Nabdi Supply\CODE_CHAT_NABDI_SUPPLY_V1_BUILD.md`. It's the spec; this message is the summary.

**Sources (read-only):**
- Supply design: https://www.figma.com/design/JQwXya61gTBSESpw5yfQRy/Nabdi-Supply. Pages 3:3–3:17 cover 11 modules, each in AR and EN, at 1440 and 768.
- Nabdi DS: https://www.figma.com/design/dzx4lpdiQ1hhQP6wON2mLX/Nabdi-Design-System. The DS coding briefs are `D:\INetwork\Nabdi\Design System\CODE_CHAT_NABDI_DS_W1.md` … `W4.md`, plus REQUIREMENTS.md and nabdi-tokens.css.
- Frame ids, data and decisions: `D:\INetwork\Nabdi\Nabdi Supply\nabdi-supply-web\docs\DESIGN_LOG.md`.
- Use the Figma connector (`create_session` → `get_metadata` / `get_design_context` / `get_screenshot`). Load the `figma:figma-design-to-code` skill first. Never edit Figma.

**Stack:**
- Next.js 16 App Router, Tailwind v4, shadcn/ui (rtl), next-intl (`/ar` default, `/en`), next/font/local, iconsax-reactjs, Recharts via the shadcn chart.
- Route Handlers + a JSON store with seed data.
- Vitest + Playwright.
- Port **3300**.
- Repo: local `D:\INetwork\Nabdi\Nabdi Supply\nabdi-supply-web` (it exists; scaffold into it, don't clone). GitHub: https://github.com/inetwork-me/nabdi-supply-next.git, already set as `origin`. **Never push to it until I say so.**

**Ask me before scaffolding:** JavaScript or TypeScript? The product brief says JavaScript.

**Rules:**
- **Design system first, and never go outside it.**
  - Pages use only `src/components/ui` + `src/components/nabdi` and token classes: no one-off styling, no invented components.
  - If something is missing from the DS, stop and list it for the design chat.
- Figma wins over every document. Copy comes word for word from Figma: Saudi Arabic, «تشغيلة», «الإشعارات», no «تم».
- RTL with logical classes only. Latin digits. Prices, phone numbers and order/batch numbers stay LTR inside Arabic.
- Arabic primary button rightmost; English primary last. Outline, never ghost.
- No native inputs. Every date uses the shared Hijri Date Picker (Umm al-Qura default).
- Gold only for offers. Equal-height cards. Visible focus ring, 44 px targets, aria-labels.
- Money in halalas, VAT 15%, FEFO then FIFO. The assistant engine is a pure function with unit tests.
- Modular per branch and role: hiding a module never breaks a flow. Never app-only: send by SMS / WhatsApp / Email / print (mocked locally).

**Waves (report after each one and wait for my OK):**
0. **Design system:** scaffold, then every DS component the pages use (1:1 with the Figma sets) + Supply Sidebar / Rail + `/[locale]/ds` + `design-sync.json`. I approve the DS before any page.
1. **Foundation:** shell, routes, data store + seed, helpers, FEFO, P&L, assistant engine + tests.
2. Dashboard, Stock, Smart assistant.
3. RFQ, Compare prices, Purchase orders, Receiving & returns.
4. Marketplace + checkout, My listings, Sales orders.
5. Invoices & payments, Reports, Providers.
6. Settings, Notifications, Help, and the final end-to-end pass.

**Inside every wave:**
1. Map with 1 read-only agent.
2. You alone do the shared plumbing.
3. 2–3 builder agents work in parallel, each in its own folders only.
4. Connect.
5. Verify: lint, build, tests, AR/EN screenshots at 1440 and 768 against Figma, every click.
6. 1 fresh read-only review agent (give it the brief, not your conclusions).
7. Fix, then report.

Commit locally after each step. **Don't push until I say so.**
