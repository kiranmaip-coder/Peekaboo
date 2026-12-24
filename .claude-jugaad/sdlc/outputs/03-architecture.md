---
stage: architecture
generated_by: design-architect-skill
stack:
  backend: none
  frontend: vanilla-html-css-js
based_on: [.claude-jugaad/sdlc/outputs/01-requirements.md, .claude-jugaad/sdlc/outputs/02-feasibility.md]
status: draft
---

# Architecture — Sticky-note app

## Overview
A single-page, client-only app. The browser loads `index.html`, which pulls in `styles.css` and one classic script, `app.js`. There is no server. All state lives in memory as an array of cards and is mirrored to `localStorage`.

Flow in words: user event (click, key, drag) -> **Actions** change the **Model** -> **Views** update only the affected card -> **Store** saves to `localStorage` (debounced) -> on failure, **Notice** shows a banner. On page load: Store reads and validates -> Model fills -> Board renders every card.

```
index.html ── styles.css
    └── app.js
          ├── Store   (localStorage read/write, errors)
          ├── Model   (cards array, create/update/delete)
          ├── Board   (renders cards, drag, scroll size, z-order)
          ├── Card    (text/checklist UI, color, pin, delete)
          ├── Search  (filters/dims cards)
          └── Notice  (banner + delete-confirm dialog)
```

The app ships as three files in one folder and no build step. Using a classic script (no ES modules) keeps it working when `index.html` is opened straight from disk.

## Components & responsibilities

### Store
Reads and writes the saved board. Debounces saves (about 300 ms; saves immediately after drag end and delete). Wraps every storage call in try/catch.
Does not know about the DOM or card rules.
serves: REQ-008, REQ-012, REQ-011

### Model
Holds the in-memory `cards` array and the only functions that change it: add, update text, set color, toggle pin, set position, toggle checklist mode, add/edit/remove/tick items, delete. Calls Store after each change.
Does not touch the DOM.
serves: REQ-001, REQ-002, REQ-004, REQ-005, REQ-006, REQ-009

### Board
Owns the scrollable board area. Renders cards at their `x`/`y`, grows to fit the right-most and bottom-most card, clamps positions to `x >= 0, y >= 0`, assigns stacking order (pinned above unpinned, last-touched on top within each group), and handles pointer drag from a card's header. Updates only the dragged element while moving, and commits the position to Model on release.
Does not decide what a card contains.
serves: REQ-003, REQ-005, REQ-011

### Card
Builds one card's DOM: header (drag handle, color picker, pin, checklist toggle, delete), body (text area or checklist items). Every control is a real button or input with a visible focus. A focused card can be moved with arrow keys (10 px; 50 px with Shift) as the keyboard alternative to dragging.
Does not save anything itself; it calls Model.
serves: REQ-001, REQ-002, REQ-004, REQ-005, REQ-009, REQ-013

### Search
Reads the search box and marks each card as matching or not (case-insensitive, over text and checklist item text). Non-matching cards get a dimmed class. Shows "No matching notes" when nothing matches. Typing in the box never changes the stored data.
serves: REQ-007

### Notice
Shows the persistent banner for storage problems and the native `<dialog>` for "Delete this note?" with Delete and Cancel.
serves: REQ-006, REQ-012, REQ-013

## Data model
One saved value under the key `stickynotes.v1`:

```
{
  version: 1,
  cards: [
    {
      id: string,                   // unique, never reused
      type: "text" | "checklist",
      text: string,                 // used when type = "text"
      items: [ { id, text, done } ],// used when type = "checklist"
      color: "yellow"|"pink"|"blue"|"green"|"orange",
      x: number, y: number,         // px, >= 0
      pinned: boolean,
      touched: number               // counter for stacking order inside each layer
    }
  ]
}
```

- Both `text` and `items` are kept on a card, so switching modes does not lose content. Switching to checklist turns each line of text into an item, and switching back joins items into lines.
- Array order is not the display order; `pinned` and `touched` decide stacking.
- The `version` field lets a later change migrate old data instead of breaking it.
- If stored data fails to parse, the raw string is copied to `stickynotes.v1.corrupt`, the app starts empty and saving stays paused until the user chooses "Start fresh" in the banner (AC-012.2).

## API boundaries
There is no network API. The only external boundary is the browser's `localStorage` (keys above) and its native `<dialog>`. Nothing is sent anywhere, and no microphone or other permission is requested.

## Integration points
None. Known risks are in the browser itself: private-browsing modes with a tiny or disabled quota, and a user clearing site data. Both are handled by the Store/Notice behavior above.

## Chosen stack & rationale
### Backend
None. The spec forbids a backend, accounts and network use (REQ-008, REQ-010). Confirms `02-feasibility.md`.
### Frontend
Plain HTML, CSS and JavaScript, no framework and no build step. Confirms `02-feasibility.md` and the user's choice. One classic `app.js`, written as separate sections (the six components above) so it stays readable and can be split into modules later if the app grows.

## Non-functional design
- **Security:** card text is always inserted as text (`textContent`/`value`), never as HTML, so pasted markup cannot run. Stored data is validated on load (right types, allowed colors, numeric positions) and bad cards are dropped. No third-party scripts.
- **Performance (REQ-011):** while dragging, only the dragged card's position changes, and nothing is saved until release. Typing is saved on a debounce. Search toggles a class rather than rebuilding cards.
- **Accessibility (REQ-013):** real buttons and labels, visible focus rings, arrow-key movement, dialog focus handling, and a color palette checked for 4.5:1 contrast against the card text color.
- **Observability:** console warnings for storage errors; no tracking or analytics.
- **Scaling:** one board per browser; about 200 cards is the planned ceiling.

## Open risks
- Pointer capture during drag must handle leaving the window and the top-left clamp.
- Converting between text and checklist modes should be tested so no content is lost.
- Contrast must be verified for each of the 5 colors once the palette is picked.
- `localStorage` may be unavailable in some privacy modes; the Notice path must be tested.

## Gaps (REQs no component serves)
None. REQ-010 (plain web page) is served by the file layout and absence of a backend rather than by a single component.
