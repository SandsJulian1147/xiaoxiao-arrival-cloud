**Source Visual Truth**
- Path: `/Users/zengxin/.codex/generated_images/019f1e65-6411-7301-8efa-3549f6966fac/call_FUFPg5GO6BcKN8WN1LjIFjzG.png`
- Target: 390 x 844 mobile viewport, "写下今天" diary layout with apricot/cream/sage palette.

**Implementation Evidence**
- Local URL: `http://localhost:3000/`
- Viewport: 390 x 844
- Final implementation screenshot: `/Users/zengxin/Documents/Codex/2026-07-01/new-chat/outputs/xiaoxiao-arrival-cloud/qa-mobile/16-home-cta-final.png`
- Source comparison state: logged-in family home, today tab, selected visual direction.
- Browser console/errors: checked during flow; no blocking runtime errors after server restart.

**Primary Interactions Tested**
- Logged in and used existing invitation/session flow.
- Verified 妈妈 identity home and 爸爸 identity home.
- Added and edited daily record.
- Added and edited checkup record.
- Added, completed, and edited preparation task.
- Viewed collaboration activity.
- Triggered share invite and verified manual-copy fallback.
- Viewed memory book.
- Saved family settings and confirmed persistence after reload.
- Tested bottom navigation across 今日、记录、计划、我们.

**Findings**
- No remaining P0/P1/P2 issues.

**Resolved Issues**
- [P1] Mobile viewport and hit target drift
  Earlier evidence: document width exceeded 390px and form button centers were outside the visible viewport.
  Fix: added `viewport` export in `src/app/layout.tsx`; added `min-width: 0` safeguards to layout containers and constrained the date rail to internal horizontal scrolling.
  Post-fix evidence: browser reported `innerWidth: 390`, `documentElement.scrollWidth: 390`, and daily save worked at 390px.

- [P2] Primary action below first viewport
  Earlier evidence: the "写下今天" action was below the first 390 x 844 viewport after the first redesign pass.
  Fix: moved the primary CTA directly after the pregnancy progress section.
  Post-fix evidence: final screenshot shows the CTA in viewport; runtime measured button rect at `x: 16`, `y: 601`, `width: 358`, `height: 66`, visible in viewport.

- [P2] Share invite failure did not expose full manual fallback
  Earlier evidence: browser clipboard/share permission failure only showed an error toast.
  Fix: added a read-only manual-copy invitation textarea with the invitation text and code.
  Post-fix evidence: 我们 page shows "手动复制" and invite code.

**Required Fidelity Surfaces**
- Fonts and typography: system Chinese stack matches the app context; larger editorial home title, 14-16px body baseline, no negative letter spacing, no clipped labels observed.
- Spacing and layout rhythm: mobile-first 390px shell, fixed bottom navigation, airy diary sections, and fewer stacked cards; no horizontal scroll after fixes.
- Colors and visual tokens: cream/apricot/light stone/sage/clay tokens match the selected visual direction closely enough for MVP implementation.
- Image quality and asset fidelity: selected generated visual assets were cropped into `public/design-assets/` and used for the top avatar, ultrasound, pregnancy-week fruit, and memory thumbnails.
- Copy and content: all visible app text is Chinese; existing product fields and data meanings are preserved.

**Comparison History**
- Iteration 1: implementation loaded but revealed missing viewport meta and horizontal overflow; fixed layout width and viewport.
- Iteration 2: browser validation was temporarily blocked by local dev-server restart; user restarted server.
- Iteration 3: final pass verified 390px mobile home, nav, daily record, checkup, task, activity, invite, memory, settings, and both roles.

**Follow-up Polish**
- [P3] Replace letter-based bottom navigation markers with a proper icon set when adding an icon dependency is acceptable.
- [P3] Generate dedicated standalone artwork assets instead of crops from the selected mock for sharper production imagery.
- [P3] Tune the displayed pregnancy-day calculation/copy if the family wants the headline number to mean a specific milestone instead of current stored due-date math.

final result: passed
