# Neon Arcade — Browser Games

Five trending browser games rebuilt as one polished, dependency-free arcade
with **HTML, CSS and vanilla JavaScript**. No build step, no libraries —
open `index.html` or serve the folder statically.

## Games

| Game | Highlights |
|---|---|
| 🐍 **Neon Snake** | Canvas rendering, speed ramp, keyboard/WASD/swipe/on-screen D-pad, persistent best score |
| **2048** | Full slide-and-merge engine (no chain merges), score + best, swipe support, win/game-over detection |
| 💣 **Minesweeper** | 9×9 / 10 mines, first-click-safe board generation, flood-fill reveal, flags + flag mode, timer |
| ◆ **Memory Match** | Shuffled 8-pair deck, move/pair counters, timer, flip animations |
| 🧱 **Neon Breakout** | `requestAnimationFrame` game loop, paddle angle control, brick collision, lives and levels |

## Engineering notes

- **Pure logic, tested separately** — `js/logic.js` holds the game rules
  (2048 merging, minesweeper generation + flood reveal, snake stepping,
  memory deck) with zero DOM code, so the same file runs in the browser
  and under Node.
- **8 unit tests** in `tests/logic.test.js` (seeded RNG for determinism):
  `node tests/logic.test.js`
- Responsive layout, touch controls, `localStorage` best scores / play count,
  keyboard focus states and ARIA labels on boards and controls.

## Run / deploy

```bash
python3 -m http.server 8000   # then open http://localhost:8000
```

Any static host works (GitHub Pages, Netlify, Vercel) — deploy the folder as-is.

## Honest scope

Personal front-end project built to practise game state machines, collision
detection and responsive UI. It is a local/portfolio project, not a
commercial game or production service.
