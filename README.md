# timepass — Praveen ke chhote games

Eight small browser games on one page, **HTML, CSS and vanilla
JavaScript**, no libraries. The page is styled like a school notebook —
ruled lines, red margin, ballpoint-pen blue, a sticky note and hand-drawn
wobbly buttons — because that's where these games started, doodled in a
copy. Game names are in Hinglish (saanp, bomb dhundho, jugnu pakdo…)
the way I'd actually say them. No build step —
open `index.html` or serve the folder statically.

## Games

| Game | Highlights |
|---|---|
| **Snake** | Canvas rendering, speed ramp, keyboard/WASD/swipe/on-screen D-pad, persistent best score |
| **2048** | Full slide-and-merge engine (no chain merges), score + best, swipe support, win/game-over detection |
| **Minesweeper** | 9×9 / 10 mines, first-click-safe board generation, flood-fill reveal, flags + flag mode, timer |
| **Memory** | Shuffled 8-pair deck, move/pair counters, timer, flip animations |
| **Breakout** | `requestAnimationFrame` game loop, paddle angle control, brick collision, lives and levels |
| **Highway** | Pseudo-3D racer at dusk: watercolour sky bands, scrolling lane dashes, traffic, near-miss bonuses |
| **Jugnu Pakdo** | Firefly arena at night: catch the yellow fireflies, dodge red shards that chase you, dash, particle bursts |
| **Ticket Tower** | Timing stacker: overhang trims and falls, perfect-snap detection, rising camera |

## Engineering notes

- **Pure logic, tested separately** — `js/logic.js` holds the game rules
  (2048 merging, minesweeper generation + flood reveal, snake stepping,
  memory deck, stack trimming, arena collision, racer steering) with zero DOM code, so the same file runs in the browser
  and under Node.
- **11 unit tests** in `tests/logic.test.js` (seeded RNG for determinism):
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
