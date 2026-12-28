/* Pure game logic — shared by the browser UI and the Node test suite. */
(function (root, factory) {
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.TimepassLogic = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  /* ---------- 2048 ---------- */
  // Slide + merge one row to the left. Returns {row, gained, moved}.
  function slideMergeRow(row) {
    const tiles = row.filter(v => v !== 0);
    const out = [];
    let gained = 0;
    for (let i = 0; i < tiles.length; i++) {
      if (tiles[i] === tiles[i + 1]) {
        const merged = tiles[i] * 2;
        out.push(merged);
        gained += merged;
        i++; // merged tile cannot merge again this move
      } else {
        out.push(tiles[i]);
      }
    }
    while (out.length < row.length) out.push(0);
    return { row: out, gained, moved: out.some((v, i) => v !== row[i]) };
  }

  function transpose(grid) {
    return grid[0].map((_, c) => grid.map(r => r[c]));
  }

  // Move a 4x4 grid in a direction: 'left' | 'right' | 'up' | 'down'.
  function move2048(grid, dir) {
    let work = grid.map(r => r.slice());
    if (dir === 'up' || dir === 'down') work = transpose(work);
    if (dir === 'right' || dir === 'down') work = work.map(r => r.slice().reverse());
    let gained = 0, moved = false;
    work = work.map(row => {
      const res = slideMergeRow(row);
      gained += res.gained;
      moved = moved || res.moved;
      return res.row;
    });
    if (dir === 'right' || dir === 'down') work = work.map(r => r.slice().reverse());
    if (dir === 'up' || dir === 'down') work = transpose(work);
    return { grid: work, gained, moved };
  }

  function hasMoves2048(grid) {
    for (let r = 0; r < grid.length; r++)
      for (let c = 0; c < grid.length; c++) {
        if (grid[r][c] === 0) return true;
        if (c + 1 < grid.length && grid[r][c] === grid[r][c + 1]) return true;
        if (r + 1 < grid.length && grid[r][c] === grid[r + 1][c]) return true;
      }
    return false;
  }

  /* ---------- Minesweeper ---------- */
  function neighbours(r, c, rows, cols) {
    const out = [];
    for (let dr = -1; dr <= 1; dr++)
      for (let dc = -1; dc <= 1; dc++) {
        if (!dr && !dc) continue;
        const nr = r + dr, nc = c + dc;
        if (nr >= 0 && nr < rows && nc >= 0 && nc < cols) out.push([nr, nc]);
      }
    return out;
  }

  // Deterministic RNG for tests; pass Math.random in the UI.
  function mulberry32(seed) {
    return function () {
      seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // Build a board; safeR/safeC (first click) and its neighbours never hold mines.
  function createMinesBoard(rows, cols, mineCount, safeR, safeC, rng) {
    rng = rng || Math.random;
    const safe = new Set([safeR + ',' + safeC]);
    neighbours(safeR, safeC, rows, cols).forEach(([r, c]) => safe.add(r + ',' + c));
    const cells = [];
    for (let r = 0; r < rows; r++)
      for (let c = 0; c < cols; c++)
        cells.push({ r, c, mine: false, open: false, flag: false, n: 0 });
    const candidates = cells.filter(cell => !safe.has(cell.r + ',' + cell.c));
    // Fisher-Yates shuffle of candidate cells, take the first mineCount.
    for (let i = candidates.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [candidates[i], candidates[j]] = [candidates[j], candidates[i]];
    }
    candidates.slice(0, mineCount).forEach(cell => { cell.mine = true; });
    const at = (r, c) => cells[r * cols + c];
    cells.forEach(cell => {
      cell.n = neighbours(cell.r, cell.c, rows, cols)
        .filter(([r, c]) => at(r, c).mine).length;
    });
    return cells;
  }

  // Flood-fill reveal from a cell. Returns number of newly opened cells,
  // or -1 if the cell is a mine.
  function revealMines(cells, rows, cols, r, c) {
    const at = (rr, cc) => cells[rr * cols + cc];
    const start = at(r, c);
    if (start.mine) return -1;
    let opened = 0;
    const stack = [start];
    while (stack.length) {
      const cell = stack.pop();
      if (cell.open || cell.flag || cell.mine) continue;
      cell.open = true;
      opened++;
      if (cell.n === 0)
        neighbours(cell.r, cell.c, rows, cols)
          .forEach(([nr, nc]) => stack.push(at(nr, nc)));
    }
    return opened;
  }

  /* ---------- Memory match ---------- */
  function createMemoryDeck(symbols, rng) {
    rng = rng || Math.random;
    const deck = symbols.concat(symbols).map((symbol, i) => ({ id: i, symbol }));
    for (let i = deck.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [deck[i], deck[j]] = [deck[j], deck[i]];
    }
    return deck;
  }

  /* ---------- Snake ---------- */
  const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };

  // Advance the snake one tick. Mutates state {snake, dir, food, cols, rows}.
  // Returns 'eat' | 'die' | 'move'.
  function stepSnake(state) {
    const [dx, dy] = DIRS[state.dir];
    const head = { x: state.snake[0].x + dx, y: state.snake[0].y + dy };
    if (head.x < 0 || head.y < 0 || head.x >= state.cols || head.y >= state.rows)
      return 'die';
    const eating = head.x === state.food.x && head.y === state.food.y;
    // Tail cell vacates unless eating, so it is not a collision.
    const body = eating ? state.snake : state.snake.slice(0, -1);
    if (body.some(s => s.x === head.x && s.y === head.y)) return 'die';
    state.snake.unshift(head);
    if (eating) return 'eat';
    state.snake.pop();
    return 'move';
  }

  function randomFood(cols, rows, snake, rng) {
    rng = rng || Math.random;
    const taken = new Set(snake.map(s => s.x + ',' + s.y));
    const free = [];
    for (let x = 0; x < cols; x++)
      for (let y = 0; y < rows; y++)
        if (!taken.has(x + ',' + y)) free.push({ x, y });
    return free[Math.floor(rng() * free.length)] || null;
  }

  /* ---------- Stack tower ---------- */
  // Drop a sliding block onto the one below. Returns the surviving
  // overlap {x, width}, whether it was a perfect snap, or null on a miss.
  function stackDrop(moving, below, snap) {
    snap = snap == null ? 6 : snap;
    if (Math.abs(moving.x - below.x) <= snap && Math.abs(moving.width - below.width) <= snap)
      return { x: below.x, width: below.width, perfect: true };
    const x = Math.max(moving.x, below.x);
    const right = Math.min(moving.x + moving.width, below.x + below.width);
    if (right - x <= 0) return null;
    return { x, width: right - x, perfect: false };
  }

  /* ---------- Arena / racer helpers ---------- */
  function circlesOverlap(a, b) {
    const dx = a.x - b.x, dy = a.y - b.y, r = a.r + b.r;
    return dx * dx + dy * dy < r * r;
  }
  // Steer a normalised lane position (-1..1) toward input, clamped to road.
  function steer(pos, input, dt, rate) {
    const next = pos + input * (rate || 1.9) * dt;
    return Math.max(-1, Math.min(1, next));
  }

  return {
    slideMergeRow, move2048, hasMoves2048,
    neighbours, mulberry32, createMinesBoard, revealMines,
    createMemoryDeck, stepSnake, randomFood, DIRS,
    stackDrop, circlesOverlap, steer
  };
});
