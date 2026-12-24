# Decision log
Append-only. Never edit or delete an entry. To change a decision, add a new entry that says "supersedes D-<n>".
Entry format is described in the ctx skill.

## D-1: Build a sticky-note (card) app, not voice notes
- Decision: the product is a sticky-note board app; voice is dropped.
- Why: user found voice too complex and asked specifically for a card / sticky-note app, not limited to one hour.

## D-2: Sticky-note app scope (from /jugaad:clarify)
- Decision: free-form board that scrolls and grows; 5 colors (yellow, pink, blue, green, orange); fixed card size; desktop only; plain web page; localStorage; checklist cards as the only extra; delete asks for confirmation.
- Why: keeps the app small and achievable while still a proper product. Trash/undo, export/import, dark mode, PWA, resizing and touch were left out of scope.
- Affects: REQ-003, REQ-004, REQ-006, REQ-008, REQ-009, REQ-010.

## D-3: Build a basic, aesthetic Notepad-style app (supersedes the sticky-board scope in D-2)
- Decision: v1 is a Notepad-like note-taking app (notes list, editor, search, autosave, download .txt, delete) in plain HTML/CSS/JS with localStorage. Files: index.html, styles.css, app.js in the project root.
- Update (D-4): Matcha (soft sage, pastel cards, floating white sheet) chosen from the 4 canvas designs and is now the default theme, alongside Terminal and Scrawl. Added All/Pinned filter tabs with counts and friendly dates ("Today, 3:33 PM", "Yesterday"). No task list was used; built from the user's description.
- Update (D-5): user only wants light and dark, not three themes. Terminal CSS removed; the Theme button is now a Dark mode / Light mode toggle on Matcha (follows the system setting first, then remembers the choice in localStorage key notepad.mode). Scrawl base styles remain in styles.css as the underlying base that Matcha overrides.
- Why: user asked for "a basic note taking app which is similar to notepad" after several pivots, and said plain HTML/CSS/JS is enough. Spec files 01-03 still describe the sticky-note board and are out of date; update them or leave them as a later option.
