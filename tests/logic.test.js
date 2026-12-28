'use strict';
const assert = require('node:assert');
const L = require('../js/logic.js');
let passed = 0;
function test(name, fn) { fn(); passed++; console.log('ok -', name); }

/* 2048 */
test('2048 slide merges pairs once', () => {
  assert.deepStrictEqual(L.slideMergeRow([2, 2, 2, 2]).row, [4, 4, 0, 0]);
  assert.deepStrictEqual(L.slideMergeRow([2, 2, 4, 0]).row, [4, 4, 0, 0]); // no chain merge
  assert.strictEqual(L.slideMergeRow([2, 2, 4, 0]).gained, 4);
  assert.deepStrictEqual(L.slideMergeRow([0, 0, 0, 0]).row, [0, 0, 0, 0]);
  assert.strictEqual(L.slideMergeRow([2, 4, 8, 16]).moved, false);
});
test('2048 moves in all four directions', () => {
  const g = [[2, 0, 0, 2], [0, 0, 0, 0], [4, 0, 0, 0], [4, 0, 0, 0]];
  assert.deepStrictEqual(L.move2048(g, 'left').grid[0], [4, 0, 0, 0]);
  assert.deepStrictEqual(L.move2048(g, 'right').grid[0], [0, 0, 0, 4]);
  const up = L.move2048(g, 'up').grid;
  assert.deepStrictEqual([up[0][0], up[1][0]], [2, 8]); // 2 stays, 4+4 merges below it
  const down = L.move2048(g, 'down').grid;
  assert.deepStrictEqual([down[2][0], down[3][0]], [2, 8]);
});
test('2048 game-over detection', () => {
  assert.strictEqual(L.hasMoves2048([[2, 4], [4, 2]]), false);
  assert.strictEqual(L.hasMoves2048([[2, 2], [4, 8]]), true);
  assert.strictEqual(L.hasMoves2048([[2, 0], [4, 8]]), true);
});

/* Minesweeper */
test('minesweeper first click area is mine-free and counts are right', () => {
  const cells = L.createMinesBoard(9, 9, 10, 4, 4, L.mulberry32(42));
  assert.strictEqual(cells.filter(c => c.mine).length, 10);
  L.neighbours(4, 4, 9, 9).concat([[4, 4]]).forEach(([r, c]) =>
    assert.strictEqual(cells[r * 9 + c].mine, false));
  cells.forEach(cell => {
    const expected = L.neighbours(cell.r, cell.c, 9, 9)
      .filter(([r, c]) => cells[r * 9 + c].mine).length;
    assert.strictEqual(cell.n, expected);
  });
});
test('minesweeper flood reveal opens blanks, mine returns -1', () => {
  const cells = L.createMinesBoard(9, 9, 10, 0, 0, L.mulberry32(7));
  const opened = L.revealMines(cells, 9, 9, 0, 0);
  assert.ok(opened > 1, 'corner blank should flood-open');
  const mine = cells.find(c => c.mine);
  assert.strictEqual(L.revealMines(cells, 9, 9, mine.r, mine.c), -1);
});

/* Memory */
test('memory deck has each symbol exactly twice', () => {
  const deck = L.createMemoryDeck(['a', 'b', 'c', 'd'], L.mulberry32(1));
  assert.strictEqual(deck.length, 8);
  ['a', 'b', 'c', 'd'].forEach(s =>
    assert.strictEqual(deck.filter(c => c.symbol === s).length, 2));
});

/* Snake */
test('snake moves, eats, and dies on wall/self', () => {
  const s = { cols: 10, rows: 10, dir: 'right', food: { x: 5, y: 5 },
              snake: [{ x: 3, y: 5 }, { x: 2, y: 5 }, { x: 1, y: 5 }] };
  assert.strictEqual(L.stepSnake(s), 'move');
  assert.deepStrictEqual(s.snake[0], { x: 4, y: 5 });
  assert.strictEqual(L.stepSnake(s), 'eat');
  assert.strictEqual(s.snake.length, 4);
  s.dir = 'up'; s.food = { x: 0, y: 0 };
  for (let i = 0; i < 5; i++) L.stepSnake(s);
  assert.strictEqual(L.stepSnake(s), 'die'); // wall
  const self = { cols: 10, rows: 10, dir: 'down', food: { x: 9, y: 9 },
    snake: [{ x: 5, y: 5 }, { x: 5, y: 6 }, { x: 4, y: 6 }, { x: 4, y: 5 }] };
  assert.strictEqual(L.stepSnake(self), 'die'); // body (not tail)
});
test('snake food never spawns on the snake', () => {
  const snake = [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 0, y: 1 }];
  for (let seed = 0; seed < 50; seed++) {
    const f = L.randomFood(3, 3, snake, L.mulberry32(seed));
    assert.ok(!snake.some(s => s.x === f.x && s.y === f.y));
  }
});

/* Stack / arena / racer */
test('stack drop trims overhang, snaps perfect, misses clean', () => {
  assert.deepStrictEqual(L.stackDrop({x:130,width:100},{x:100,width:100}),
    {x:130,width:70,perfect:false});
  assert.deepStrictEqual(L.stackDrop({x:103,width:100},{x:100,width:100}),
    {x:100,width:100,perfect:true});
  assert.strictEqual(L.stackDrop({x:260,width:100},{x:100,width:100}), null);
});
test('arena circles overlap only when truly touching', () => {
  assert.strictEqual(L.circlesOverlap({x:0,y:0,r:10},{x:15,y:0,r:10}), true);
  assert.strictEqual(L.circlesOverlap({x:0,y:0,r:10},{x:25,y:0,r:10}), false);
});
test('racer steering clamps to the road', () => {
  assert.strictEqual(L.steer(0.95, 1, 1), 1);
  assert.strictEqual(L.steer(-0.95, -1, 1), -1);
  assert.ok(Math.abs(L.steer(0, 1, 0.1) - 0.19) < 1e-9);
});

console.log(`\n${passed}/11 tests passed`);
