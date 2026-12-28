'use strict';
const L = window.ArcadeLogic;
const $ = id => document.getElementById(id);
const store = {
  get(k, d) { try { const v = localStorage.getItem('neon-arcade:' + k); return v === null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem('neon-arcade:' + k, JSON.stringify(v)); } catch {} }
};
let plays = store.get('plays', 0);
function countPlay() { plays++; store.set('plays', plays); $('totalPlays').textContent = plays; }
$('totalPlays').textContent = plays;

/* ---------------- Tabs ---------------- */
let activeGame = 'snake';
document.querySelectorAll('.tab').forEach(tab => {
  tab.addEventListener('click', () => {
    document.querySelectorAll('.tab').forEach(t => { t.classList.remove('active'); t.setAttribute('aria-selected', 'false'); });
    document.querySelectorAll('.panel').forEach(p => p.classList.remove('active'));
    tab.classList.add('active'); tab.setAttribute('aria-selected', 'true');
    activeGame = tab.dataset.game;
    $('panel-' + activeGame).classList.add('active');
    if (activeGame !== 'snake') snake.pause();
    if (activeGame !== 'breakout') breakout.pause();
  });
});
function swipe(el, onSwipe) {
  let sx = 0, sy = 0;
  el.addEventListener('touchstart', e => { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
  el.addEventListener('touchend', e => {
    const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return;
    onSwipe(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up'));
  }, { passive: true });
}

/* ---------------- Snake ---------------- */
const snake = (() => {
  const cv = $('snakeCanvas'), ctx = cv.getContext('2d');
  const COLS = 22, ROWS = 22, CELL = cv.width / COLS;
  let state, score, timer = null, queuedDir = null, speed;
  $('snakeBest').textContent = store.get('snakeBest', 0);
  function reset() {
    state = { cols: COLS, rows: ROWS, dir: 'right',
      snake: [{ x: 8, y: 11 }, { x: 7, y: 11 }, { x: 6, y: 11 }], food: null };
    state.food = L.randomFood(COLS, ROWS, state.snake);
    score = 0; speed = 150; queuedDir = null;
    $('snakeScore').textContent = 0; draw();
  }
  function draw() {
    ctx.fillStyle = '#0a0e22'; ctx.fillRect(0, 0, cv.width, cv.height);
    ctx.strokeStyle = 'rgba(255,255,255,.045)';
    for (let i = 1; i < COLS; i++) {
      ctx.beginPath(); ctx.moveTo(i * CELL, 0); ctx.lineTo(i * CELL, cv.height); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, i * CELL); ctx.lineTo(cv.width, i * CELL); ctx.stroke();
    }
    // food
    ctx.fillStyle = '#f472b6';
    ctx.beginPath();
    ctx.arc(state.food.x * CELL + CELL / 2, state.food.y * CELL + CELL / 2, CELL * 0.34, 0, Math.PI * 2);
    ctx.fill();
    state.snake.forEach((s, i) => {
      const t = i / Math.max(1, state.snake.length - 1);
      ctx.fillStyle = i === 0 ? '#22d3ee' : `rgb(${34 + t * 130},${211 - t * 80},238)`;
      const pad = i === 0 ? 1.5 : 2.5;
      ctx.beginPath();
      ctx.roundRect(s.x * CELL + pad, s.y * CELL + pad, CELL - pad * 2, CELL - pad * 2, 6);
      ctx.fill();
    });
  }
  function tick() {
    if (queuedDir) {
      const [dx, dy] = L.DIRS[queuedDir], [cx, cy] = L.DIRS[state.dir];
      if (!(dx === -cx && dy === -cy)) state.dir = queuedDir;
      queuedDir = null;
    }
    const result = L.stepSnake(state);
    if (result === 'die') {
      pause();
      const best = Math.max(score, store.get('snakeBest', 0));
      store.set('snakeBest', best); $('snakeBest').textContent = best;
      $('snakeStatus').textContent = `Game over — score ${score}. Press Start to play again.`;
      $('snakeStart').textContent = '▶ Play again';
      return;
    }
    if (result === 'eat') {
      score += 10; $('snakeScore').textContent = score;
      state.food = L.randomFood(COLS, ROWS, state.snake);
      if (!state.food) { pause(); $('snakeStatus').textContent = 'You filled the board. Legendary!'; return; }
      if (speed > 70) { speed -= 4; restartTimer(); }
    }
    draw();
  }
  function restartTimer() { clearInterval(timer); timer = setInterval(tick, speed); }
  function start() {
    if (timer) return;
    if ($('snakeStart').textContent.includes('again')) reset();
    countPlay(); restartTimer();
    $('snakeStart').textContent = '▶ Running…';
    $('snakeStatus').textContent = 'Good luck!';
  }
  function pause() {
    if (!timer) return;
    clearInterval(timer); timer = null;
    if (!$('snakeStatus').textContent.includes('Game over'))
      $('snakeStatus').textContent = 'Paused.';
    if ($('snakeStart').textContent.includes('Running')) $('snakeStart').textContent = '▶ Resume';
  }
  $('snakeStart').addEventListener('click', start);
  $('snakePause').addEventListener('click', pause);
  document.querySelectorAll('.dpad button').forEach(b =>
    b.addEventListener('click', () => { queuedDir = b.dataset.dir; if (!timer) start(); }));
  swipe(cv, dir => { queuedDir = dir; });
  reset();
  return { pause, start, setDir(d) { queuedDir = d; }, running: () => !!timer };
})();

/* ---------------- 2048 ---------------- */
const g2048 = (() => {
  const boardEl = $('g2048Board');
  let grid, score, over, newCell = null;
  $('g2048Best').textContent = store.get('g2048Best', 0);
  function spawn() {
    const empty = [];
    grid.forEach((row, r) => row.forEach((v, c) => { if (!v) empty.push([r, c]); }));
    if (!empty.length) return;
    const [r, c] = empty[Math.floor(Math.random() * empty.length)];
    grid[r][c] = Math.random() < 0.9 ? 2 : 4;
    newCell = r + ',' + c;
  }
  function render() {
    boardEl.innerHTML = '';
    grid.forEach((row, r) => row.forEach((v, c) => {
      const d = document.createElement('div');
      d.className = 'tile' + (newCell === r + ',' + c ? ' new' : '');
      d.dataset.v = v; d.textContent = v || '';
      boardEl.appendChild(d);
    }));
    $('g2048Score').textContent = score;
  }
  function newGame() {
    grid = Array.from({ length: 4 }, () => [0, 0, 0, 0]);
    score = 0; over = false; spawn(); spawn(); render();
    $('g2048Status').textContent = 'Slide the tiles.';
    countPlay();
  }
  function move(dir) {
    if (over) return;
    const res = L.move2048(grid, dir);
    if (!res.moved) return;
    grid = res.grid; score += res.gained; spawn(); render();
    const best = Math.max(score, store.get('g2048Best', 0));
    store.set('g2048Best', best); $('g2048Best').textContent = best;
    if (grid.flat().includes(2048)) $('g2048Status').textContent = '🎉 2048! Keep going for a higher score.';
    else if (!L.hasMoves2048(grid)) { over = true; $('g2048Status').textContent = `No moves left — final score ${score}.`; }
  }
  $('g2048New').addEventListener('click', newGame);
  swipe(boardEl, move);
  newGame(); plays--; store.set('plays', plays); $('totalPlays').textContent = plays; // initial board isn't a play
  return { move };
})();

/* ---------------- Minesweeper ---------------- */
(() => {
  const ROWS = 9, COLS = 9, MINES = 10, boardEl = $('minesBoard');
  let cells = null, started = false, over = false, flagMode = false, opened = 0, seconds = 0, timer = null;
  function render() {
    boardEl.innerHTML = '';
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
      const cell = cells ? cells[r * COLS + c] : null;
      const b = document.createElement('button');
      b.className = 'mine-cell';
      b.setAttribute('aria-label', `row ${r + 1} column ${c + 1}`);
      if (cell && cell.open) {
        b.classList.add('open');
        if (cell.mine) { b.textContent = '💣'; b.classList.add('boom'); }
        else if (cell.n) { b.textContent = cell.n; b.dataset.n = cell.n; }
      } else if (cell && cell.flag) b.textContent = '🚩';
      b.addEventListener('click', () => click(r, c));
      b.addEventListener('contextmenu', e => { e.preventDefault(); toggleFlag(r, c); });
      boardEl.appendChild(b);
    }
    const flags = cells ? cells.filter(x => x.flag).length : 0;
    $('minesLeft').textContent = MINES - flags;
  }
  function newGame() {
    cells = null; started = false; over = false; opened = 0; seconds = 0;
    clearInterval(timer); timer = null;
    $('minesTime').textContent = 0;
    $('minesStatus').textContent = 'Find all 10 mines.';
    render();
  }
  function toggleFlag(r, c) {
    if (over || !cells) return;
    const cell = cells[r * COLS + c];
    if (cell.open) return;
    cell.flag = !cell.flag; render();
  }
  function click(r, c) {
    if (over) return;
    if (!started) {
      cells = L.createMinesBoard(ROWS, COLS, MINES, r, c);
      started = true; countPlay();
      timer = setInterval(() => { seconds++; $('minesTime').textContent = seconds; }, 1000);
    }
    if (flagMode) { toggleFlag(r, c); return; }
    const cell = cells[r * COLS + c];
    if (cell.open || cell.flag) return;
    const res = L.revealMines(cells, ROWS, COLS, r, c);
    if (res === -1) {
      over = true; clearInterval(timer);
      cells.forEach(x => { if (x.mine) x.open = true; });
      $('minesStatus').textContent = '💥 Boom! Press New game to retry.';
    } else {
      opened += res;
      if (opened === ROWS * COLS - MINES) {
        over = true; clearInterval(timer);
        $('minesStatus').textContent = `🏆 Cleared in ${seconds}s!`;
      }
    }
    render();
  }
  $('minesNew').addEventListener('click', newGame);
  $('minesFlag').addEventListener('click', () => {
    flagMode = !flagMode;
    $('minesFlag').textContent = `🚩 Flag mode: ${flagMode ? 'on' : 'off'}`;
    $('minesFlag').setAttribute('aria-pressed', String(flagMode));
  });
  newGame();
})();

/* ---------------- Memory ---------------- */
(() => {
  const SYMBOLS = ['◆', '●', '▲', '■', '★', '♥', '♣', '♠'];
  const boardEl = $('memBoard');
  let deck, flipped, matched, moves, lock, seconds, timer;
  function newGame() {
    deck = L.createMemoryDeck(SYMBOLS);
    flipped = []; matched = 0; moves = 0; lock = false; seconds = 0;
    clearInterval(timer); timer = null;
    $('memMoves').textContent = 0; $('memPairs').textContent = 0; $('memTime').textContent = 0;
    $('memStatus').textContent = 'Pick a card.';
    boardEl.innerHTML = '';
    deck.forEach((card, i) => {
      const b = document.createElement('button');
      b.className = 'mem-card'; b.textContent = card.symbol;
      b.setAttribute('aria-label', 'hidden card');
      b.addEventListener('click', () => flip(i, b));
      boardEl.appendChild(b);
    });
  }
  function flip(i, el) {
    if (lock || el.classList.contains('flipped') || el.classList.contains('matched')) return;
    if (!timer) { countPlay(); timer = setInterval(() => { seconds++; $('memTime').textContent = seconds; }, 1000); }
    el.classList.add('flipped'); el.setAttribute('aria-label', deck[i].symbol);
    flipped.push({ i, el });
    if (flipped.length < 2) return;
    moves++; $('memMoves').textContent = moves;
    const [a, b] = flipped; flipped = [];
    if (deck[a.i].symbol === deck[b.i].symbol) {
      a.el.classList.add('matched'); b.el.classList.add('matched');
      matched++; $('memPairs').textContent = matched;
      $('memStatus').textContent = matched === SYMBOLS.length
        ? `🏆 All pairs in ${moves} moves, ${seconds}s!` : 'Match! Keep going.';
      if (matched === SYMBOLS.length) clearInterval(timer);
    } else {
      lock = true;
      setTimeout(() => { a.el.classList.remove('flipped'); b.el.classList.remove('flipped'); lock = false; }, 750);
    }
  }
  $('memNew').addEventListener('click', newGame);
  newGame();
})();

/* ---------------- Breakout ---------------- */
const breakout = (() => {
  const cv = $('brCanvas'), ctx = cv.getContext('2d');
  const W = cv.width, H = cv.height;
  const COLS = 8, ROWS = 5, BW = (W - 40) / COLS, BH = 20;
  const COLORS = ['#f472b6', '#a78bfa', '#22d3ee', '#34d399', '#fbbf24'];
  let paddle, ball, bricks, score, lives, level, raf = null, keys = {};
  function buildBricks() {
    bricks = [];
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++)
      bricks.push({ x: 20 + c * BW, y: 50 + r * (BH + 8), alive: true, color: COLORS[r] });
  }
  function resetBall() {
    ball = { x: W / 2, y: H - 60, vx: 3.2 * (Math.random() < .5 ? -1 : 1), vy: -3.6, r: 8 };
  }
  function reset(full) {
    paddle = { x: W / 2 - 55, w: 110, h: 13, y: H - 32 };
    if (full) { score = 0; lives = 3; level = 1; buildBricks(); }
    resetBall(); sync(); draw();
  }
  function sync() { $('brScore').textContent = score; $('brLives').textContent = lives; $('brLevel').textContent = level; }
  function draw() {
    ctx.fillStyle = '#0a0e22'; ctx.fillRect(0, 0, W, H);
    bricks.forEach(b => {
      if (!b.alive) return;
      ctx.fillStyle = b.color;
      ctx.beginPath(); ctx.roundRect(b.x + 3, b.y, BW - 6, BH, 6); ctx.fill();
    });
    ctx.fillStyle = '#22d3ee';
    ctx.beginPath(); ctx.roundRect(paddle.x, paddle.y, paddle.w, paddle.h, 7); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(ball.x, ball.y, ball.r, 0, Math.PI * 2); ctx.fill();
  }
  function step() {
    if (keys.ArrowLeft) paddle.x -= 7;
    if (keys.ArrowRight) paddle.x += 7;
    paddle.x = Math.max(0, Math.min(W - paddle.w, paddle.x));
    ball.x += ball.vx; ball.y += ball.vy;
    if (ball.x < ball.r || ball.x > W - ball.r) ball.vx *= -1;
    if (ball.y < ball.r) ball.vy = Math.abs(ball.vy);
    // paddle bounce with angle control
    if (ball.vy > 0 && ball.y + ball.r >= paddle.y && ball.y < paddle.y + paddle.h &&
        ball.x >= paddle.x && ball.x <= paddle.x + paddle.w) {
      const rel = (ball.x - (paddle.x + paddle.w / 2)) / (paddle.w / 2);
      const speed = Math.hypot(ball.vx, ball.vy) * 1.01;
      ball.vx = speed * rel * 0.85;
      ball.vy = -Math.sqrt(Math.max(4, speed * speed - ball.vx * ball.vx));
      ball.y = paddle.y - ball.r;
    }
    for (const b of bricks) {
      if (!b.alive) continue;
      if (ball.x > b.x && ball.x < b.x + BW && ball.y > b.y && ball.y < b.y + BH) {
        b.alive = false; score += 10; ball.vy *= -1; sync();
        break;
      }
    }
    if (bricks.every(b => !b.alive)) {
      level++; buildBricks(); resetBall(); sync();
      $('brStatus').textContent = `Level ${level}! Faster now.`;
      ball.vx *= 1.15; ball.vy *= 1.15;
    }
    if (ball.y > H + ball.r) {
      lives--; sync();
      if (lives <= 0) {
        pause();
        $('brStatus').textContent = `Game over — score ${score}. Launch to play again.`;
        $('brStart').textContent = '▶ Play again';
        reset(true); return;
      }
      $('brStatus').textContent = `${lives} ${lives === 1 ? 'life' : 'lives'} left.`;
      resetBall();
    }
    draw();
    raf = requestAnimationFrame(step);
  }
  function start() {
    if (raf) return;
    if ($('brStart').textContent.includes('again')) reset(true);
    countPlay();
    $('brStart').textContent = '▶ Playing…';
    $('brStatus').textContent = 'Clear the wall!';
    raf = requestAnimationFrame(step);
  }
  function pause() {
    if (!raf) return;
    cancelAnimationFrame(raf); raf = null;
    if ($('brStart').textContent.includes('Playing')) $('brStart').textContent = '▶ Resume';
  }
  $('brStart').addEventListener('click', start);
  function movePaddle(clientX) {
    const rect = cv.getBoundingClientRect();
    const x = (clientX - rect.left) * (W / rect.width);
    paddle.x = Math.max(0, Math.min(W - paddle.w, x - paddle.w / 2));
    if (!raf) draw();
  }
  cv.addEventListener('mousemove', e => movePaddle(e.clientX));
  cv.addEventListener('touchmove', e => { e.preventDefault(); movePaddle(e.touches[0].clientX); }, { passive: false });
  document.addEventListener('keydown', e => { keys[e.key] = true; });
  document.addEventListener('keyup', e => { keys[e.key] = false; });
  reset(true);
  return { pause };
})();

/* ---------------- Global keys ---------------- */
document.addEventListener('keydown', e => {
  const dirs = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right',
                 w: 'up', s: 'down', a: 'left', d: 'right',
                 W: 'up', S: 'down', A: 'left', D: 'right' };
  if (activeGame === 'snake') {
    if (e.code === 'Space') { e.preventDefault(); snake.running() ? snake.pause() : snake.start(); }
    else if (dirs[e.key]) { e.preventDefault(); snake.setDir(dirs[e.key]); if (!snake.running()) snake.start(); }
  } else if (activeGame === 'g2048' && dirs[e.key]) {
    e.preventDefault(); g2048.move(dirs[e.key]);
  }
});
