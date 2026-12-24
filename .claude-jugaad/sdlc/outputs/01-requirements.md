---
stage: requirements
generated_by: requirement-skill
stack:
  backend: unknown-not-yet-decided
  frontend: unknown-not-yet-decided
based_on: []
status: draft
---

# Requirements — Sticky-note app

## Source
Pasted by user / this chat (no email or chat thread). Clarifying answers: free-form board, checklist cards as the only extra, delivered as a plain web page, storage in localStorage.

## Summary
A proper sticky-note app that runs in the browser. Users create colored cards on a free-form board, edit them in place, drag them anywhere, pin, delete, search and tick checklist items. Everything is saved in the browser, with no backend, accounts or voice.

## Requirements (the spec)

### REQ-001: Create a card
The system shall let the user add a new card to the board. Type: functional.
- [ ] AC-001.1 Clicking "New note" adds a card to the board with an empty, focused text area.
- [ ] AC-001.2 A new card gets a default color and a position that does not hide existing cards completely.

### REQ-002: Edit card text in place
The system shall let the user edit a card's text directly on the card, saving automatically. Type: functional.
- [ ] AC-002.1 Typing in a card changes its text with no separate save button.
- [ ] AC-002.2 After a page reload the edited text is still there.

### REQ-003: Drag cards on a free-form board
The system shall let the user drag a card to any position on the board and remember that position. Type: functional.
- [ ] AC-003.1 Dragging a card by its header moves it to the drop position.
- [ ] AC-003.2 The board scrolls and grows as cards are dragged toward its right and bottom edges, and a card cannot be dropped above or left of the board's top-left corner.
- [ ] AC-003.3 After a page reload each card is at its last dropped position.

### REQ-004: Card colors
The system shall let the user choose a card's color from a fixed set. Type: functional.
- [ ] AC-004.1 Each card offers exactly 5 colors to pick from: yellow, pink, blue, green and orange.
- [ ] AC-004.2 The chosen color is shown immediately and kept after a reload.

### REQ-005: Pin a card
The system shall let the user pin a card so it stays on top of other cards. Type: functional.
- [ ] AC-005.1 A pin control toggles a card between pinned and unpinned, with a visible pinned state.
- [ ] AC-005.2 A pinned card is drawn above unpinned cards, including after it overlaps one.
- [ ] AC-005.3 The pinned state is kept after a reload.

### REQ-006: Delete a card
The system shall let the user delete a card, asking for confirmation first. Type: functional.
- [ ] AC-006.1 A delete control asks "Delete this note?" before removing anything.
- [ ] AC-006.2 Confirming removes the card and it does not return after a reload.
- [ ] AC-006.3 Cancelling leaves the card unchanged.

### REQ-007: Search cards
The system shall let the user search cards by text. Type: functional.
- [ ] AC-007.1 Typing in the search box dims or hides cards whose text (including checklist items) does not match, case-insensitively.
- [ ] AC-007.2 Clearing the search box shows all cards again.
- [ ] AC-007.3 When nothing matches, a "No matching notes" message is shown.

### REQ-008: Save in the browser
The system shall store all cards in the browser's localStorage and restore them on load. Type: functional.
- [ ] AC-008.1 Closing and reopening the page shows the same cards with the same text, color, position, pinned state and checklist state.
- [ ] AC-008.2 No network request is needed for any feature.

### REQ-009: Checklist cards
The system shall let the user make a card a checklist with items that can be ticked. Type: functional.
- [ ] AC-009.1 A card can be switched to checklist mode and items can be added, edited and removed.
- [ ] AC-009.2 Ticking an item shows it as done, and the state is kept after a reload.

### REQ-010: Plain web page, no backend
The system shall run as a plain web page with no backend, accounts or voice input. Type: non-functional.
- [ ] AC-010.1 The app works when its files are opened in a current desktop browser (Chrome, Edge, Firefox) with no server-side code.
- [ ] AC-010.2 No sign-in is required and no microphone permission is requested.

### REQ-011: Responsiveness
The system shall stay responsive with a realistic number of cards. Type: non-functional.
- [ ] AC-011.1 With 200 cards on the board, typing and dragging respond in under 100 ms.

### REQ-012: Storage failure handling
The system shall not lose data silently when browser storage is unavailable, full or corrupt. Type: non-functional.
- [ ] AC-012.1 If saving fails, a visible message tells the user their changes are not being saved.
- [ ] AC-012.2 If stored data cannot be read, the app starts with an empty board and tells the user, and does not overwrite the unreadable data until the user acts.

### REQ-013: Keyboard use and readability
The system shall be usable by keyboard and have readable text. Type: non-functional.
- [ ] AC-013.1 Every control (new, color, pin, checklist, delete, search) can be reached and used with the keyboard and shows a visible focus.
- [ ] AC-013.2 Card text and its background meet a contrast ratio of at least 4.5:1 for every color in the set.

## Assumptions
- About 200 cards is a realistic upper limit. If users go far beyond it, REQ-011 and localStorage limits (about 5 MB) need revisiting.
- Deleting is permanent once confirmed, since trash and undo are out of scope.
- One browser profile holds one board; there is no multi-device sync.

## Open questions
None.

## Clarifications
- Which card colors? -> 5 classic: yellow, pink, blue, green, orange (affects REQ-004, REQ-013)
- How big is the board? -> Scrollable and grows with the cards (affects REQ-003)
- Should cards be resizable? -> No, one fixed size; long text scrolls inside the card (affects REQ-001, REQ-002)
- Touch screens? -> Desktop only, mouse and keyboard (affects REQ-003, REQ-010)

## Tech stack hints from the client
No stack was named. Delivered as a plain web page (no installable PWA), data in localStorage, no backend. Left for feasibility-decision-skill.

## Out of scope
Voice input, accounts or sync, trash and undo, export and import, dark mode, installable PWA or offline mode, images, Markdown, tags, card resizing, touch and mobile support.
