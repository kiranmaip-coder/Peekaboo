---
stage: feasibility
generated_by: feasibility-decision-skill
stack:
  backend: none
  frontend: vanilla-html-css-js
based_on: [.claude-jugaad/sdlc/outputs/01-requirements.md]
status: draft
---

# Feasibility & Stack Decision — Sticky-note app

## Verdict
**Go.** Every requirement (REQ-001 to REQ-013) is achievable in a browser with standard web APIs and no third-party service. There is no data dependency, integration or deadline risk. The only real effort is in getting drag and drop, the checklist card and the storage-failure handling right.

## Feasibility by area
| Area | Verdict | Reasoning |
|---|---|---|
| Create, edit, delete, colors (REQ-001/002/004/006) | Feasible | Plain DOM work. Autosave on the input event, confirm dialog on delete. |
| Drag on a growing board (REQ-003) | Feasible with caveats | Pointer events handle mouse drag. The board must grow to the right and bottom and clamp at the top-left (AC-003.2), which needs a little layout care. |
| Pin and stacking order (REQ-005) | Feasible | A z-index rule; pinned cards sit in a higher layer. |
| Search (REQ-007) | Feasible | Case-insensitive match over text and checklist items; dim or hide non-matches. |
| Persistence (REQ-008) | Feasible | localStorage holds about 5 MB, far more than 200 short cards need. |
| Checklist cards (REQ-009) | Feasible | A card holds an array of items instead of one text value; this affects the data model, so decide it early. |
| Performance, 200 cards (REQ-011) | Feasible | Fine if saving is debounced and only the moved card is re-styled while dragging. |
| Storage failure handling (REQ-012) | Feasible | Wrap reads and writes in try/catch, show a banner, and never overwrite unreadable data. |
| Keyboard and contrast (REQ-013) | Feasible with caveats | Needs real buttons, visible focus, and a contrast check on all 5 colors. Dragging by keyboard needs an alternative, such as arrow keys on a focused card. |

## Risks and mitigations
- **Silent data loss** from storage quota, private-browsing mode or corrupt data. Mitigate with try/catch, a visible banner and a backup copy of the unreadable string (REQ-012).
- **Drag edge cases:** dropping off the top-left, scrolling while dragging, text selection during a drag. Mitigate by dragging only from the card header and capturing the pointer.
- **Keyboard-only dragging** is easy to forget. Mitigate by planning arrow-key movement in the design.
- **One browser, one board.** Clearing site data deletes everything, and there is no export (out of scope). Accept this and say so in the UI or README.
- **Opening via file://:** ES modules are blocked from local files in Chrome. Mitigate by using a single classic script (or inline script) so double-clicking `index.html` works.

## Recommended stack
### Backend
**None.** The spec says no backend, no accounts and no network (REQ-008, REQ-010). Python/FastAPI is this team's default, but it would add a server for no benefit here, so it is rejected for this project.
### Frontend
**Plain HTML, CSS and JavaScript** (your choice), with no framework or build step. Open `index.html` and it runs.
Considered and rejected: React + Vite and Svelte + Vite. They would suit a much bigger app, but add Node, a build and a dev server to what is a single-screen board.
### Infra / hosting (if relevant at this stage)
None required. It can be opened from disk or served as static files from any static host later.

## Rough complexity / timeline read
Small. Roughly a day or two of focused work for the full spec, including checklist cards, the storage banner, keyboard support and testing. The first working version (create, edit, drag, color, save) is a few hours. This is a sanity check, not a commitment.

## Carried-forward assumptions
- Desktop browsers only (Chrome, Edge, Firefox); no touch support.
- About 200 cards is the realistic upper limit.
- Delete is permanent after confirmation; there is no trash or undo.
- One browser profile holds one board.
