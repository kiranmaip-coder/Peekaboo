---
stage: test-evaluation
generated_by: test-evaluation-skill
stack:
  backend: node-http (server/server.js, no dependencies)
  frontend: vanilla-html-css-js (Electron shell)
based_on: [package.json, server/server.js, merge.js, share.js, app.js, main.js]
status: draft
scope: whole app (Peekaboo), run 2026-12-23
---

# Test & Evaluation Plan - Peekaboo (whole app)

The 01-03 spec files still describe an early sticky-note board and are out of date, so there are no REQ/AC ids to map to.
Acceptance criteria below are new: NT-* (notes), SH-* (sharing server), MG-* (merge), PK-* (packaging). The earlier hyperlink criteria LK-1..LK-8 are kept at the end.
No LLM feature is tested (the "Ask an AI" button only opens an external site). No evaluation section.

## What was actually run on 2026-12-23
| Layer | Command / method | Result |
|---|---|---|
| Static | `node --check` on all 18 JS files | 18/18 parse |
| Unit | `npm test` -> `tests/merge.test.js` (10 cases) | 10/10 pass |
| Integration | `npm test` -> `tests/server.test.js` (16 cases, real server on a temp port, temp data file) | 16/16 pass |
| UI smoke | Browser pane on `http://localhost:5182` (python http.server, no Electron) | passes, see table |
| Packaging | Compare `index.html` assets to `build.files` | **fails** (PK-1) |
| Second run | mind map, graph, sketch, import/export, backup, mascots, settings, Electron + stickies | see Second run |

### Automated cases (covers)
- **Merge** (MG-1 identical edits collapse; MG-2 one-sided edits applied; MG-3 edits at both ends kept; MG-4 clash keeps both versions; MG-5 empty base; MG-6 unicode/emoji; MG-7 4M-cell size guard does not hang).
- **Sync server** (SH-1 register validates username and secret length; SH-2 a taken name with another secret is refused 403; SH-3 secrets stored only as hashes; SH-4 every private route 401 without valid credentials; SH-5 share, duplicate 409, bad id 400; SH-6 non-members get 404 and see nothing; SH-7 add member (unknown 404, duplicate 409); SH-8 push fast-forward and no-op keep/bump `rev` correctly; SH-9 concurrent edits merged; SH-10 images add-only; SH-11 only owner removes others; SH-12 leave, and owner leaving ends sharing; SH-13 bad JSON 400, unknown route 404, CORS preflight 204; SH-14 live SSE event reaches a member).

### UI smoke (browser pane, manual-scripted)
| Case | Result | covers |
|---|---|---|
| First run shows owner-account dialog; create account | pass, password stored salted+hashed (64 hex) | NT-1 |
| Type title and body | pass | NT-2 |
| URL in body becomes link chip and clickable text | pass | LK-1/3 |
| Reload keeps notes, theme, open tab | pass | NT-3 |
| New note in new tab | pass | NT-4 |
| Pin: counts update, pinned sorted first, "PINNED" tag | pass | NT-5 |
| Search "EGGS" matches "eggs", highlights, counts stay | pass | NT-6 |
| Search with no hits shows "Nothing matches" | pass | NT-6 |
| Clear search restores list | pass | NT-6 |
| Light/dark toggle, persisted | pass | NT-7 |
| HTML/script text in title and body (`<img onerror>`, `<script>`, `<svg onload>`) shown as text in list, search highlights and delete dialog; `window.__xss` never set | pass | NT-8 |
| Delete asks "This cannot be undone"; Cancel keeps both notes; Delete removes, survives reload | pass | NT-9 |

## Second run (same day): the areas skipped in the first run
| Area | How | Result |
|---|---|---|
| Mind map | Browser pane: open, add branch, name it, Add to note | pass; map inserted as a picture in the note. It starts with only the note title, not the note's bullets (MM-1) |
| Graph view | Wrote [[Groceries]] and [[Missing note]] in a note, opened Graph | pass; "2 notes, 2 links", missing target shown as hollow dot, close works |
| Sketch pad | Box tool, pen, undo, redo, Add to note | pass; sketch embedded in note |
| Import | Dropped 7 files: .md, .csv, .json, .html, .txt, corrupt .docx, empty .txt | 5 notes made (csv to table, json to code block, html to markdown with script/onclick removed); the 2 bad files were skipped and named in the status message. pass |
| Import script text | Imported .md containing a script tag | shown as text, nothing ran. pass |
| Backup and restore | Download backup (7 notes, 53 KB), then import that file back | works, but notes are **duplicated** (7 to 14) (BK-1) |
| Markdown export | More menu, Save as Markdown | file produced (22 KB, includes embedded pictures) |
| Mascots | Selected all 12 options (none, 10 mascots, everyone) | no errors; Gloop renders correctly. Looks and animations not judged |
| Settings, theme, user and split menus | Opened each, walked all 10 Settings sections | open and switch with no errors |
| Keyboard focus | Tab walk | visible 2px focus outline |
| Quick accessibility probe | DOM checks | page language, title, viewport, one h1, one main landmark present; no unnamed buttons or fields, no images without alt, no duplicate ids, no positive tabindex, reduced-motion styles exist. My contrast calculation flagged note-list text, but it cannot read the gradient card backgrounds and screenshots look readable: **unverified**. This is not a WCAG audit |
| Electron app | Ran a copy of main.js against a throw-away data folder with the debug port on (your running Peekaboo was not touched) | window loads; preload exposes only the 8 documented functions; page has no Node access; zoom in/out/reset works; AI config returns model and URL only (the .env holds no secret); first-run account creation works; **sticky window opens, shows the note, and edits made in the sticky appear in the main note** |
| Not run | reminders firing and desktop notifications, voice typing (needs microphone and Win+H), tray, open-in-Chrome (would launch your browser), real two-user sharing in the UI, a real .docx import, the packaged exe | |

New findings from this run:
- **BK-1:** importing a backup file adds every note again, so restoring into the same app doubles the notes. The Settings text says restoring adds notes, so this may be intended, but a duplicate check by note id would avoid surprise.
- **MM-1:** the Mind map button is described as "turn this note's ideas into a map", but for a note with a bullet outline it opened a map with only the note title. Confirm whether it should read the outline.
- **SH-15 (cause narrowed):** the repeated `/api/register` 400s appear on first run before any account exists, and in the Electron run they kept repeating every 8 s after the account was created. Likely `share.js` reads the profile once at load and keeps an empty username. Not confirmed in code.
- **EL-1:** the Electron main process logged an unhandled promise rejection at start-up ("Render frame was disposed before WebFrameMain could be accessed", from `setVisualZoomLevelLimits` in `createWindow`). Seen once with the debug port enabled, so it may be timing related. Add a `.catch` or call it after the window is ready.
- Imported files each open their own tab, so a bulk import fills the tab bar.

## Test strategy by layer
### Unit
`merge.js` is already a UMD module and is tested. Most other logic lives in one 10,000-line IIFE (`app.js`) and is only reachable through the page. Extract the pure helpers (link parsing, title derivation, search matching, date/reminder parsing `@tomorrow 5pm`, markdown import/export) to modules and run them with `node --test`. Target: 90% on merge and extracted helpers (data-loss risk), no blanket number elsewhere.

### Integration
`tests/server.test.js` is the pattern: spawn real code, temp data, talk HTTP. Still to add: server restart reloads `data.json`; data file corrupt on start; body over 25 MB rejected; 100 notes shared per user; two SSE clients.

### End-to-end
Playwright `_electron.launch` against `main.js` with a temp user-data dir. Priority flows (worst to break): first-run account and PIN lock; create/edit/autosave/reload; delete with undo of nothing (no trash exists); share with a second profile and live update; import/export; sticky window open/close; reminder fires. Run before each release build.

## Gaps and findings
- **PK-1 (bug, confirmed): `crazy.js` and `crazy.css` are loaded by `index.html` (lines 10, 323) but missing from `package.json` `build.files`.** The portable build would 404 them, breaking the Gloop/Cubo/Zap mascots and any code that expects them. Add both to `build.files` and rebuild (`dist/` predates crazy.js, so the shipped exe cannot have them).
- **SH-15 (observation): the page sent about seven `POST /api/register` calls that all returned 400 on first load, before any account existed.** After the account was created the same call returned 200. Cause not found; check whether `share.js` runs with an empty username or secret during first-run, and whether a 400 should be retried (the code treats every non-403 failure as "cannot reach server" and retries every 8 s).
- **SH-16 (side effect of testing): the app's default share server is `http://localhost:8787`, and a server was running there.** The UI test registered the throwaway user `testuser1` in that server's live `server/data.json`. Remove that entry if you do not want it (stop the server first, or it will rewrite the file).
- `server/data.json` holds user names and password hashes and sits next to the source; keep it out of version control and out of `build.files`.
- Pinned-note tab showed a dot with no label in one run (light theme, note whose title was derived from the first line). Not reproduced in a controlled test; check tab label for untitled notes.
- Server has no rate limit on `/api/register` and no password-strength rule; secrets are 16+ chars chosen by the client. Acceptable for LAN use, note before exposing it.
- Still not covered: reminders firing, voice typing, tray behaviour, real two-user sharing in the UI, the packaged exe, and a real WCAG 2.2 audit (use the wcag22-audit skill; the probe above is not a conformance check).
- Spec drift: 01-03 describe a different product. Re-run requirement and architecture skills before using REQ ids; `traceability.md` was left untouched for that reason.

## Tooling recommendations
`node --test` (added; `npm test`), Playwright for Electron, `wcag22-audit` for accessibility, and a CI step that fails when an asset referenced by `index.html` or `sticky.html` is missing from `build.files` (a 10-line script would have caught PK-1).

## Earlier scope: hyperlinks (2026-12-17)
LK-1 typing an address then Enter makes a chip; LK-2 pasting one copied link pastes only the link; LK-3 bare address becomes a link at once; LK-4 sentences with links, and multiple links, keep old behaviour; LK-5 Ctrl+Shift+V pastes plain text; LK-6 the Add-a-link panel keeps only the address; LK-7 chip or raw address click opens the browser; LK-8 link-only first line gives a distinguishable title.
Integration cases for LK-1..4, 6, 8 passed on 2026-12-17; LK-5 and LK-7 in Electron are still not run. LK-1 and LK-3 re-confirmed above.
