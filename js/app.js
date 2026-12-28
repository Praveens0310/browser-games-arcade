'use strict';
const L = window.TimepassLogic;
const $ = id => document.getElementById(id);
const store = {
  get(k, d) { try { const v = localStorage.getItem('timepass:' + k) ?? localStorage.getItem('browser-games:' + k); return v === null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem('timepass:' + k, JSON.stringify(v)); } catch {} }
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
    if (activeGame !== 'racer') racer.pause();
    if (activeGame !== 'arena') arena.pause();
    if (activeGame !== 'stack') stackGame.pause();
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
    ctx.fillStyle = '#fffdf2'; ctx.fillRect(0, 0, cv.width, cv.height);
    ctx.strokeStyle = 'rgba(38,50,77,.10)';
    for (let i = 1; i < COLS; i++) {
      ctx.beginPath(); ctx.moveTo(i * CELL, 0); ctx.lineTo(i * CELL, cv.height); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, i * CELL); ctx.lineTo(cv.width, i * CELL); ctx.stroke();
    }
    // food
    ctx.fillStyle = '#b3402e';
    ctx.beginPath();
    ctx.arc(state.food.x * CELL + CELL / 2, state.food.y * CELL + CELL / 2, CELL * 0.34, 0, Math.PI * 2);
    ctx.fill();
    state.snake.forEach((s, i) => {
      const t = i / Math.max(1, state.snake.length - 1);
      ctx.fillStyle = i === 0 ? '#26324d' : (i % 2 ? '#3f7d5a' : '#4c8a66');
      const pad = i === 0 ? 1.5 : 2.5;
      ctx.beginPath();
      ctx.roundRect(s.x * CELL + pad, s.y * CELL + pad, CELL - pad * 2, CELL - pad * 2, 6);
      ctx.fill();
      if (i === 0) { // eyes, looking where it's going
        const [dx, dy] = L.DIRS[state.dir];
        ctx.fillStyle = '#fffdf2';
        [[-dy, dx], [dy, -dx]].forEach(([ox, oy]) => {
          ctx.beginPath();
          ctx.arc(s.x * CELL + CELL / 2 + dx * 4 + ox * 4, s.y * CELL + CELL / 2 + dy * 4 + oy * 4, 2.4, 0, Math.PI * 2);
          ctx.fill();
        });
      }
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
      $('snakeStatus').textContent = `apni hi poonchh kaat li, score ${score}. phir se?`;
      $('snakeStart').textContent = 'phir se khelo';
      return;
    }
    if (result === 'eat') {
      score += 10; $('snakeScore').textContent = score;
      state.food = L.randomFood(COLS, ROWS, state.snake);
      if (!state.food) { pause(); $('snakeStatus').textContent = 'poora board bhar diya. ye to kamaal hai.'; return; }
      if (speed > 70) { speed -= 4; restartTimer(); }
    }
    draw();
  }
  function restartTimer() { clearInterval(timer); timer = setInterval(tick, speed); }
  function start() {
    if (timer) return;
    if ($('snakeStart').textContent.includes('phir se')) reset();
    countPlay(); restartTimer();
    $('snakeStart').textContent = 'chal raha hai…';
    $('snakeStatus').textContent = 'chalo. deewar se bach ke.';
  }
  function pause() {
    if (!timer) return;
    clearInterval(timer); timer = null;
    if (!$('snakeStatus').textContent.includes('Game over'))
      $('snakeStatus').textContent = 'ruka hua hai. saanp intezaar kar raha hai.';
    if ($('snakeStart').textContent.includes('chal raha')) $('snakeStart').textContent = 'wapas chalao';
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
    $('g2048Status').textContent = 'corner wala tareeka yaad hai na?';
    countPlay();
  }
  function move(dir) {
    if (over) return;
    const res = L.move2048(grid, dir);
    if (!res.moved) return;
    grid = res.grid; score += res.gained; spawn(); render();
    const best = Math.max(score, store.get('g2048Best', 0));
    store.set('g2048Best', best); $('g2048Best').textContent = best;
    if (grid.flat().includes(2048)) $('g2048Status').textContent = '2048 ban gaya. sach me. aage khelo ge?';
    else if (!L.hasMoves2048(grid)) { over = true; $('g2048Status').textContent = `board atak gaya, score ${score}. corner ne dhokha diya.`; }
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
        if (cell.mine) { b.textContent = '✸'; b.classList.add('boom'); }
        else if (cell.n) { b.textContent = cell.n; b.dataset.n = cell.n; }
      } else if (cell && cell.flag) b.textContent = '⚑';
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
    $('minesStatus').textContent = 'das bomb hain. soch ke khodna.';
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
      $('minesStatus').textContent = 'dhamaka. wahi wala tha.';
    } else {
      opened += res;
      if (opened === ROWS * COLS - MINES) {
        over = true; clearInterval(timer);
        $('minesStatus').textContent = `${seconds} second me saaf kar diya. haath steady hai tumhara.`;
      }
    }
    render();
  }
  $('minesNew').addEventListener('click', newGame);
  $('minesFlag').addEventListener('click', () => {
    flagMode = !flagMode;
    $('minesFlag').textContent = `jhanda mode: ${flagMode ? 'on' : 'off'}`;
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
    $('memStatus').textContent = 'koi ek card ultao.';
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
        ? `saari jodiyan, ${moves} move, ${seconds} second. meri yaad se to tez ho.` : 'ek jodi mil gayi. baaki kahan the, yaad rakho.';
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
  const COLORS = ['#b3402e', '#c97b4a', '#d9a441', '#3f7d5a', '#4a5d7e'];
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
    ctx.fillStyle = '#fffdf2'; ctx.fillRect(0, 0, W, H);
    bricks.forEach(b => {
      if (!b.alive) return;
      ctx.fillStyle = b.color;
      ctx.beginPath(); ctx.roundRect(b.x + 3, b.y, BW - 6, BH, 3); ctx.fill();
      ctx.strokeStyle = '#26324d'; ctx.lineWidth = 1.6; ctx.stroke();
    });
    ctx.fillStyle = '#26324d';
    ctx.beginPath(); ctx.roundRect(paddle.x, paddle.y, paddle.w, paddle.h, 7); ctx.fill();
    ctx.fillStyle = '#b3402e';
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
      $('brStatus').textContent = `deewar gir gayi. level ${level}, ab tez hoga.`;
      ball.vx *= 1.15; ball.vy *= 1.15;
    }
    if (ball.y > H + ball.r) {
      lives--; sync();
      if (lives <= 0) {
        pause();
        $('brStatus').textContent = `life khatam, score ${score}. deewar jeet gayi is baar.`;
        $('brStart').textContent = 'phir se khelo';
        reset(true); return;
      }
      $('brStatus').textContent = `${lives} life bachi.`;
      resetBall();
    }
    draw();
    raf = requestAnimationFrame(step);
  }
  function start() {
    if (raf) return;
    if ($('brStart').textContent.includes('phir se')) reset(true);
    countPlay();
    $('brStart').textContent = 'chal raha hai…';
    $('brStatus').textContent = 'todo, todo.';
    raf = requestAnimationFrame(step);
  }
  function pause() {
    if (!raf) return;
    cancelAnimationFrame(raf); raf = null;
    if ($('brStart').textContent.includes('chal raha')) $('brStart').textContent = 'wapas chalao';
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


/* ---------------- Sunset Highway (pseudo-3D racer) ---------------- */
const racer = (() => {
  const cv = $('raceCanvas'), ctx = cv.getContext('2d');
  const W = cv.width, H = cv.height, HORIZON = 168;
  let raf = null, last = 0, pos = 0, speed = 0, dist = 0, offset = 0;
  let traffic = [], spawnIn = 0, keys = {}, pointerX = null, over = false;
  $('raceBest').textContent = store.get('raceBest', 0);

  function reset() {
    pos = 0; speed = 0; dist = 0; offset = 0; traffic = []; spawnIn = 1.2; over = false;
    $('raceDist').textContent = 0; draw();
  }
  function roadHalfAt(y) { // half-width of road at screen y
    const t = (y - HORIZON) / (H - HORIZON);
    return 26 + t * t * 235;
  }
  function drawCar(x, y, w, body, dark) {
    const h = w * 0.52;
    ctx.fillStyle = 'rgba(38,50,77,.28)';
    ctx.beginPath(); ctx.ellipse(x, y + h * 0.52, w * 0.52, h * 0.16, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#26324d'; // wheels
    [[-0.46, 0.18], [0.34, 0.18], [-0.46, -0.42], [0.34, -0.42]].forEach(([fx, fy]) =>
      ctx.fillRect(x + fx * w, y + fy * h, w * 0.13, h * 0.34));
    ctx.fillStyle = body; // body
    ctx.beginPath(); ctx.roundRect(x - w / 2, y - h / 2, w, h, w * 0.14); ctx.fill();
    ctx.strokeStyle = '#26324d'; ctx.lineWidth = Math.max(1.4, w * 0.02); ctx.stroke();
    ctx.fillStyle = dark; // cabin
    ctx.beginPath(); ctx.roundRect(x - w * 0.34, y - h * 0.52, w * 0.68, h * 0.62, w * 0.1); ctx.fill();
    ctx.fillStyle = '#fdf6df'; // rear window stripe
    ctx.fillRect(x - w * 0.3, y - h * 0.12, w * 0.6, h * 0.1);
    ctx.fillStyle = '#d9a441'; // tail lights
    ctx.fillRect(x - w * 0.44, y + h * 0.3, w * 0.16, h * 0.13);
    ctx.fillRect(x + w * 0.28, y + h * 0.3, w * 0.16, h * 0.13);
  }
  function draw() {
    // sky: printed sunset bands
    const bands = ['#7d8fb3', '#c98a7d', '#e0a37e', '#eec27f', '#f7dd9a']; // shaam ka aasmaan, paani wale rang
    bands.forEach((c, i) => { ctx.fillStyle = c; ctx.fillRect(0, i * HORIZON / bands.length, W, HORIZON / bands.length + 1); });
    // striped sun
    ctx.save();
    ctx.beginPath(); ctx.arc(W / 2, HORIZON - 6, 62, 0, Math.PI * 2); ctx.clip();
    ctx.fillStyle = '#fdf6df'; ctx.fillRect(W / 2 - 62, HORIZON - 68, 124, 124);
    ctx.fillStyle = '#b3402e';
    for (let i = 0; i < 5; i++) ctx.fillRect(W / 2 - 62, HORIZON - 34 + i * 13, 124, 3 + i * 1.6);
    ctx.restore();
    // hills, two ink layers
    [[ '#3f7d5a', 26, 0 ], [ '#26324d', 12, 90 ]].forEach(([c, amp, ph]) => {
      ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(0, HORIZON);
      for (let x = 0; x <= W; x += 28)
        ctx.lineTo(x, HORIZON - Math.abs(Math.sin((x + ph) * 0.012)) * amp - 4);
      ctx.lineTo(W, HORIZON); ctx.fill();
    });
    // ground
    ctx.fillStyle = '#e9dcbc'; ctx.fillRect(0, HORIZON, W, H - HORIZON);
    ctx.fillStyle = 'rgba(63,125,90,.16)';
    for (let i = 0; i < 7; i++) {
      const y = HORIZON + Math.pow(((i + offset) % 7) / 7, 2) * (H - HORIZON);
      ctx.fillRect(0, y, W, 3 + (y - HORIZON) * 0.05);
    }
    // road
    const cx = W / 2 - pos * 60;
    ctx.fillStyle = '#333a4d';
    ctx.beginPath();
    ctx.moveTo(cx - roadHalfAt(H), H); ctx.lineTo(cx - roadHalfAt(HORIZON), HORIZON);
    ctx.lineTo(cx + roadHalfAt(HORIZON), HORIZON); ctx.lineTo(cx + roadHalfAt(H), H);
    ctx.fill();
    // edge stripes + lane dashes, scrolling
    for (let i = 0; i < 14; i++) {
      const t0 = ((i + offset) % 14) / 14, t1 = t0 + 0.035;
      const y0 = HORIZON + t0 * t0 * (H - HORIZON), y1 = HORIZON + t1 * t1 * (H - HORIZON);
      ctx.fillStyle = i % 2 ? '#fdf6df' : '#b3402e';
      [-1, 1].forEach(side => {
        ctx.beginPath();
        ctx.moveTo(cx + side * roadHalfAt(y0), y0); ctx.lineTo(cx + side * (roadHalfAt(y0) + 5 + t0 * 14), y0);
        ctx.lineTo(cx + side * (roadHalfAt(y1) + 5 + t1 * 14), y1); ctx.lineTo(cx + side * roadHalfAt(y1), y1);
        ctx.fill();
      });
      ctx.fillStyle = '#fdf6df';
      [-0.34, 0.34].forEach(lane => {
        const w0 = 2 + t0 * 7;
        ctx.fillRect(cx + lane * roadHalfAt(y0) * 2 * 0.5 - w0 / 2, y0, w0, Math.max(2, y1 - y0));
      });
    }
    // traffic, far to near
    traffic.slice().sort((a, b) => b.z - a.z).forEach(car => {
      const t = 1 - car.z; // 0 far, 1 at player
      const y = HORIZON + t * t * (H - HORIZON - 46);
      const x = cx + car.lane * roadHalfAt(y) * 0.66;
      drawCar(x, y, 16 + t * t * 104, car.color, '#4a5d7e');
    });
    // player
    drawCar(W / 2 + pos * (roadHalfAt(H - 52) * 0.66), H - 52, 118, '#b3402e', '#26324d');
    // speed lines when flying
    if (speed > 0.75) {
      ctx.strokeStyle = 'rgba(38,50,77,.35)'; ctx.lineWidth = 2;
      for (let i = 0; i < 8; i++) {
        const x = (i * 83 + dist * 7) % W, y = 190 + (i * 47) % 200;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + 26); ctx.stroke();
      }
    }
  }
  function step(now) {
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now;
    speed = Math.min(1, speed + dt * 0.14);
    const input = (keys.ArrowRight || keys.d || keys.D ? 1 : 0) - (keys.ArrowLeft || keys.a || keys.A ? 1 : 0);
    pos = L.steer(pos, input, dt, 1.55 + speed * 0.5);
    if (pointerX !== null) {
      const target = Math.max(-1, Math.min(1, (pointerX - W / 2) / (roadHalfAt(H - 52) * 0.66)));
      pos += (target - pos) * Math.min(1, dt * 7);
    }
    dist += dt * (26 + speed * 74);
    offset = (offset + dt * (2.2 + speed * 9)) % 14;
    $('raceDist').textContent = Math.floor(dist);
    spawnIn -= dt;
    if (spawnIn <= 0) {
      spawnIn = Math.max(0.55, 1.5 - speed * 0.8) * (0.7 + Math.random() * 0.7);
      const lanes = [-1, 0, 1].filter(l =>
        !traffic.some(c => c.lane === l && c.z > 0.82));
      if (lanes.length) traffic.push({
        lane: lanes[Math.floor(Math.random() * lanes.length)], z: 1,
        color: ['#3f7d5a', '#d9a441', '#4a5d7e', '#8a5a6b'][Math.floor(Math.random() * 4)],
        passed: false
      });
    }
    let crashed = false;
    traffic.forEach(car => {
      car.z -= dt * (0.16 + speed * 0.34);
      if (!car.passed && car.z < 0.06) {
        car.passed = true;
        if (Math.abs(car.lane - pos) < 1.05 && Math.abs(car.lane - pos) >= 0.52) {
          dist += 25; $('raceStatus').textContent = 'baal baal bache! +25m extra.';
        }
      }
      if (car.z < 0.1 && car.z > -0.05 && Math.abs(car.lane - pos) < 0.52) crashed = true;
    });
    traffic = traffic.filter(c => c.z > -0.12);
    draw();
    if (crashed) {
      over = true; pause();
      const best = Math.max(Math.floor(dist), store.get('raceBest', 0));
      store.set('raceBest', best); $('raceBest').textContent = best;
      $('raceStatus').textContent = `${Math.floor(dist)}m pe takra gaye. koi baat nahi, phir try karo.`;
      $('raceStart').textContent = 'phir chalao';
      return;
    }
    raf = requestAnimationFrame(step);
  }
  function start() {
    if (raf) return;
    if (over || $('raceStart').textContent.includes('phir se')) reset();
    countPlay(); last = performance.now();
    $('raceStart').textContent = 'gaadi chal rahi hai…';
    $('raceStatus').textContent = 'shaam ho gayi hai. aaram se chalao, par tez.';
    raf = requestAnimationFrame(step);
  }
  function pause() {
    if (!raf) return;
    cancelAnimationFrame(raf); raf = null;
    if ($('raceStart').textContent.includes('chal rahi')) $('raceStart').textContent = 'wapas chalao';
  }
  $('raceStart').addEventListener('click', start);
  function setPointer(e) {
    const rect = cv.getBoundingClientRect();
    const x = (e.touches ? e.touches[0].clientX : e.clientX);
    pointerX = (x - rect.left) * (W / rect.width);
  }
  cv.addEventListener('pointermove', setPointer);
  cv.addEventListener('pointerdown', e => { setPointer(e); if (!raf) start(); });
  cv.addEventListener('pointerleave', () => { pointerX = null; });
  document.addEventListener('keydown', e => { keys[e.key] = true; });
  document.addEventListener('keyup', e => { keys[e.key] = false; });
  reset();
  return { pause, start, running: () => !!raf };
})();

/* ---------------- Ink & Sparks (particle arena) ---------------- */
const arena = (() => {
  const cv = $('arenaCanvas'), ctx = cv.getContext('2d');
  const W = cv.width, H = cv.height;
  let raf = null, last = 0, player, shards, stars, sparks, score, lives, invuln, spawnIn, starIn, keys = {}, pointer = null, over = false;
  $('arenaBest').textContent = store.get('arenaBest', 0);
  const starField = Array.from({ length: 90 }, () => ({
    x: Math.random() * W, y: Math.random() * H, r: Math.random() * 1.6 + 0.4,
    tw: Math.random() * Math.PI * 2
  }));
  function reset() {
    player = { x: W / 2, y: H / 2, vx: 0, vy: 0, r: 13 };
    shards = []; stars = []; sparks = []; score = 0; lives = 3;
    invuln = 0; spawnIn = 0.8; starIn = 0.2; over = false;
    sync(); draw(0);
  }
  function sync() {
    $('arenaScore').textContent = score;
    $('arenaLives').textContent = lives;
  }
  function burst(x, y, color, n) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, v = 40 + Math.random() * 190;
      sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v,
        life: 0.5 + Math.random() * 0.5, color, r: 1.6 + Math.random() * 2.6 });
    }
  }
  function drawStar(x, y, r, rot) {
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const rad = i % 2 ? r * 0.45 : r, a = rot + i * Math.PI / 5 - Math.PI / 2;
      const px = x + Math.cos(a) * rad, py = y + Math.sin(a) * rad;
      i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
    }
    ctx.closePath();
  }
  function draw(now) {
    ctx.fillStyle = '#26324d'; ctx.fillRect(0, 0, W, H);
    starField.forEach(s => {
      ctx.globalAlpha = 0.35 + 0.3 * Math.sin(now / 700 + s.tw);
      ctx.fillStyle = '#fdf6df';
      ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill();
    });
    ctx.globalAlpha = 1;
    // gold stars to gather
    stars.forEach(st => {
      ctx.fillStyle = '#d9a441'; ctx.strokeStyle = '#fdf6df'; ctx.lineWidth = 1.4;
      drawStar(st.x, st.y, 13 + Math.sin(now / 240 + st.ph) * 2, now / 900 + st.ph);
      ctx.fill(); ctx.stroke();
    });
    // red shards
    shards.forEach(sh => {
      ctx.save(); ctx.translate(sh.x, sh.y); ctx.rotate(sh.rot);
      ctx.fillStyle = '#b3402e'; ctx.strokeStyle = '#fdf6df'; ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(sh.r * 1.5, 0); ctx.lineTo(-sh.r, sh.r * 0.8); ctx.lineTo(-sh.r * 0.4, 0); ctx.lineTo(-sh.r, -sh.r * 0.8);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.restore();
    });
    // sparks
    sparks.forEach(p => {
      ctx.globalAlpha = Math.max(0, p.life);
      ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
    });
    ctx.globalAlpha = 1;
    // jugnu ke peeche halki si roshni
    if (!(invuln > 0 && Math.floor(now / 110) % 2)) {
      const g = ctx.createRadialGradient(player.x, player.y, 2, player.x, player.y, 42);
      g.addColorStop(0, 'rgba(224,165,28,.55)'); g.addColorStop(1, 'rgba(224,165,28,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(player.x, player.y, 42, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#3f7d5a'; ctx.strokeStyle = '#fdf6df'; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.arc(player.x, player.y, player.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#fdf6df';
      ctx.beginPath(); ctx.arc(player.x - 4, player.y - 4, 3.4, 0, Math.PI * 2); ctx.fill();
    }
  }
  function step(now) {
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now;
    // movement: keys or pointer chase
    let ax = 0, ay = 0;
    if (keys.ArrowLeft || keys.a || keys.A) ax -= 1;
    if (keys.ArrowRight || keys.d || keys.D) ax += 1;
    if (keys.ArrowUp || keys.w || keys.W) ay -= 1;
    if (keys.ArrowDown || keys.s || keys.S) ay += 1;
    if (pointer && !ax && !ay) {
      const dx = pointer.x - player.x, dy = pointer.y - player.y;
      const d = Math.hypot(dx, dy);
      if (d > 8) { ax = dx / d; ay = dy / d; }
    }
    const dash = keys[' '] ? 1.9 : 1;
    player.vx += ax * 1500 * dash * dt;
    player.vy += ay * 1500 * dash * dt;
    player.vx *= Math.pow(0.0018, dt); player.vy *= Math.pow(0.0018, dt);
    player.x = Math.max(player.r, Math.min(W - player.r, player.x + player.vx * dt));
    player.y = Math.max(player.r, Math.min(H - player.r, player.y + player.vy * dt));
    if (Math.hypot(player.vx, player.vy) > 60)
      sparks.push({ x: player.x, y: player.y, vx: -player.vx * 0.12, vy: -player.vy * 0.12,
        life: 0.4, color: '#d9a441', r: 2.4 });
    score += dt * 4;
    // spawns
    spawnIn -= dt; starIn -= dt;
    if (spawnIn <= 0) {
      spawnIn = Math.max(0.5, 1.6 - score / 220);
      const edge = Math.floor(Math.random() * 4);
      const p = [{ x: -20, y: Math.random() * H }, { x: W + 20, y: Math.random() * H },
                 { x: Math.random() * W, y: -20 }, { x: Math.random() * W, y: H + 20 }][edge];
      shards.push({ ...p, vx: 0, vy: 0, r: 12 + Math.random() * 7, rot: 0,
        speed: 68 + Math.random() * 55 + score * 0.05 });
    }
    if (starIn <= 0 && stars.length < 3) {
      starIn = 1.6;
      stars.push({ x: 34 + Math.random() * (W - 68), y: 34 + Math.random() * (H - 68),
        r: 14, ph: Math.random() * 6 });
    }
    // shards hunt
    invuln = Math.max(0, invuln - dt);
    shards.forEach(sh => {
      const dx = player.x - sh.x, dy = player.y - sh.y, d = Math.hypot(dx, dy) || 1;
      sh.vx += (dx / d) * sh.speed * dt * 1.7;
      sh.vy += (dy / d) * sh.speed * dt * 1.7;
      const v = Math.hypot(sh.vx, sh.vy);
      if (v > sh.speed) { sh.vx *= sh.speed / v; sh.vy *= sh.speed / v; }
      sh.x += sh.vx * dt; sh.y += sh.vy * dt;
      sh.rot = Math.atan2(sh.vy, sh.vx);
    });
    // collisions
    stars = stars.filter(st => {
      if (L.circlesOverlap(player, st)) {
        score += 50; burst(st.x, st.y, '#d9a441', 22);
        $('arenaStatus').textContent = 'jugnu pakda. +50.';
        return false;
      }
      return true;
    });
    if (invuln <= 0) {
      const hit = shards.find(sh => L.circlesOverlap(player, sh));
      if (hit) {
        lives--; invuln = 1.6;
        burst(player.x, player.y, '#b3402e', 34);
        shards = shards.filter(s => s !== hit);
        $('arenaStatus').textContent = lives > 0
          ? `laal wala lag gaya. ${lives} life bachi.` : 'life khatam.';
        if (lives <= 0) {
          over = true; sync(); draw(now); pause();
          const best = Math.max(Math.floor(score), store.get('arenaBest', 0));
          store.set('arenaBest', best); $('arenaBest').textContent = best;
          $('arenaStatus').textContent = `score ${Math.floor(score)} pe khatam. phir pakdo ge?`;
          $('arenaStart').textContent = 'phir pakdo';
          return;
        }
      }
    }
    sparks.forEach(p => { p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.94; p.vy *= 0.94; p.life -= dt; });
    sparks = sparks.filter(p => p.life > 0);
    score = Math.floor(score * 10) / 10;
    $('arenaScore').textContent = Math.floor(score); $('arenaLives').textContent = lives;
    draw(now);
    raf = requestAnimationFrame(step);
  }
  function start() {
    if (raf) return;
    if (over || $('arenaStart').textContent.includes('phir se')) reset();
    countPlay(); last = performance.now();
    $('arenaStart').textContent = 'pakad rahe ho…';
    $('arenaStatus').textContent = 'peela achha, laal bura. jao.';
    raf = requestAnimationFrame(step);
  }
  function pause() {
    if (!raf) return;
    cancelAnimationFrame(raf); raf = null;
    if ($('arenaStart').textContent.includes('pakad rahe')) $('arenaStart').textContent = 'wapas chalao';
  }
  $('arenaStart').addEventListener('click', start);
  function setPointer(e) {
    const rect = cv.getBoundingClientRect();
    const src = e.touches ? e.touches[0] : e;
    pointer = { x: (src.clientX - rect.left) * (W / rect.width),
                y: (src.clientY - rect.top) * (H / rect.height) };
  }
  cv.addEventListener('pointermove', setPointer);
  cv.addEventListener('pointerdown', e => { setPointer(e); if (!raf) start(); });
  cv.addEventListener('pointerleave', () => { pointer = null; });
  document.addEventListener('keydown', e => { keys[e.key] = true; });
  document.addEventListener('keyup', e => { keys[e.key] = false; });
  reset();
  return { pause, start, running: () => !!raf };
})();

/* ---------------- Tower of Tickets (stack) ---------------- */
const stackGame = (() => {
  const cv = $('stackCanvas'), ctx = cv.getContext('2d');
  const W = cv.width, H = cv.height, BH = 30;
  const COLORS = ['#b3402e', '#c97b4a', '#d9a441', '#3f7d5a', '#4a5d7e', '#8a5a6b'];
  let raf = null, last = 0, blocks, moving, falling, camY, height, over = false, started = false;
  $('stackBest').textContent = store.get('stackBest', 0);
  function reset() {
    blocks = [{ x: W / 2 - 110, width: 220 }];
    height = 0; falling = []; camY = 0; over = false;
    spawn();
    $('stackHeight').textContent = 0;
    draw();
  }
  function spawn() {
    const below = blocks[blocks.length - 1];
    const fromLeft = blocks.length % 2 === 1;
    moving = { x: fromLeft ? -below.width : W, width: below.width,
      dir: fromLeft ? 1 : -1, speed: 150 + height * 9 };
  }
  function blockY(i) { return H - 46 - (i + 1) * BH + camY; }
  function drawTicket(x, y, w, color, label) {
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.roundRect(x, y, w, BH - 4, 5); ctx.fill();
    ctx.strokeStyle = '#26324d'; ctx.lineWidth = 2; ctx.stroke();
    ctx.strokeStyle = 'rgba(255,253,242,.75)'; ctx.lineWidth = 1.6;
    ctx.setLineDash([5, 5]);
    ctx.beginPath(); ctx.moveTo(x + 14, y + 3); ctx.lineTo(x + 14, y + BH - 7); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + w - 14, y + 3); ctx.lineTo(x + w - 14, y + BH - 7); ctx.stroke();
    ctx.setLineDash([]);
    if (label && w > 64) {
      ctx.fillStyle = '#fdf6df';
      ctx.font = '700 11px "Courier New", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(label, x + w / 2, y + BH / 2 + 3);
    }
  }
  function draw() {
    ctx.fillStyle = '#fffdf2'; ctx.fillRect(0, 0, W, H);
    // ruled-paper lines + margin
    ctx.strokeStyle = 'rgba(74,93,126,.16)'; ctx.lineWidth = 1;
    for (let y = 34; y < H; y += 30) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
    ctx.strokeStyle = 'rgba(179,64,46,.4)';
    ctx.beginPath(); ctx.moveTo(38, 0); ctx.lineTo(38, H); ctx.stroke();
    // ground hatch
    ctx.strokeStyle = '#26324d'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(0, H - 44 + camY); ctx.lineTo(W, H - 44 + camY); ctx.stroke();
    ctx.lineWidth = 1.4;
    for (let x = 6; x < W; x += 26) {
      ctx.beginPath(); ctx.moveTo(x, H - 44 + camY); ctx.lineTo(x - 9, H - 32 + camY); ctx.stroke();
    }
    blocks.forEach((b, i) =>
      drawTicket(b.x, blockY(i), b.width, COLORS[i % COLORS.length],
        i === 0 ? 'ADMIT ONE' : 'No. ' + String(i).padStart(2, '0')));
    falling.forEach(f =>
      drawTicket(f.x, f.y, f.width, f.color, ''));
    if (moving && !over)
      drawTicket(moving.x, blockY(blocks.length), moving.width,
        COLORS[blocks.length % COLORS.length], 'DROP ME');
    // height ruler
    ctx.fillStyle = '#4a4238';
    ctx.font = '700 12px "Courier New", monospace'; ctx.textAlign = 'left';
    ctx.fillText(height + ' high', 48, 26);
  }
  function step(now) {
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now;
    if (moving && !over) {
      moving.x += moving.dir * moving.speed * dt;
      if (moving.x + moving.width > W + 6) { moving.x = W + 6 - moving.width; moving.dir = -1; }
      if (moving.x < -6) { moving.x = -6; moving.dir = 1; }
    }
    falling.forEach(f => { f.y += f.vy * dt; f.vy += 900 * dt; f.x += f.vx * dt; });
    falling = falling.filter(f => f.y < H + 60);
    const targetCam = Math.max(0, (blocks.length - 11) * BH);
    camY += (targetCam - camY) * Math.min(1, dt * 5);
    draw();
    raf = requestAnimationFrame(step);
  }
  function drop() {
    if (!started || over || !moving) { start(); return; }
    const below = blocks[blocks.length - 1];
    const res = L.stackDrop(moving, below);
    if (!res) {
      falling.push({ x: moving.x, y: blockY(blocks.length), width: moving.width,
        vx: moving.dir * 60, vy: 40, color: COLORS[blocks.length % COLORS.length] });
      moving = null; over = true;
      const best = Math.max(height, store.get('stackBest', 0));
      store.set('stackBest', best); $('stackBest').textContent = best;
      $('stackStatus').textContent = `${height} oonchai pe poora miss ho gaya. hota hai.`;
      $('stackStart').textContent = 'phir banao';
      return;
    }
    // the trimmed-off piece falls away
    if (!res.perfect) {
      const overhangLeft = moving.x < below.x;
      const fw = moving.width - res.width;
      if (fw > 2) falling.push({
        x: overhangLeft ? moving.x : res.x + res.width,
        y: blockY(blocks.length), width: fw,
        vx: overhangLeft ? -70 : 70, vy: 30,
        color: COLORS[blocks.length % COLORS.length] });
    }
    blocks.push({ x: res.x, width: res.width });
    height++;
    $('stackHeight').textContent = height;
    $('stackStatus').textContent = res.perfect
      ? 'bilkul beech me gira. ekdum sahi.'
      : (res.width < 46 ? 'upar jaake patla ho raha hai…' : 'gir gaya sahi se. agla ticket.');
    if (res.perfect && height % 5 === 0) $('stackStatus').textContent = height + ' ooncha, aur abhi bhi beech me. badhiya haath hai.';
    spawn();
  }
  function start() {
    if (over || $('stackStart').textContent.includes('phir se')) reset();
    if (!started) { started = true; countPlay(); }
    if (!raf) { last = performance.now(); raf = requestAnimationFrame(step); }
    $('stackStart').textContent = 'gira do';
    if (!over) $('stackStatus').textContent = 'ruko… ab. ya ab.';
  }
  function pause() {
    if (!raf) return;
    cancelAnimationFrame(raf); raf = null;
  }
  $('stackStart').addEventListener('click', () => { started && !over ? drop() : start(); });
  cv.addEventListener('pointerdown', () => { started && !over ? drop() : start(); });
  reset();
  return { pause, start, drop, running: () => !!raf, isOver: () => over };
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
  } else if (activeGame === 'stack' && e.code === 'Space') {
    e.preventDefault(); stackGame.isOver() ? stackGame.start() : stackGame.drop();
  } else if (activeGame === 'racer' && dirs[e.key]) {
    e.preventDefault(); if (!racer.running()) racer.start();
  } else if (activeGame === 'arena' && (dirs[e.key] || e.code === 'Space')) {
    e.preventDefault(); if (!arena.running()) arena.start();
  }
});
