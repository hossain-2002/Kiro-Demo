(() => {
  const canvas = document.getElementById('board');
  const ctx = canvas.getContext('2d');
  const scoreEl = document.getElementById('score');
  const bestEl = document.getElementById('best');
  const overlay = document.getElementById('overlay');
  const overlayTitle = document.getElementById('overlay-title');
  const overlayMsg = document.getElementById('overlay-msg');
  const startBtn = document.getElementById('start-btn');

  const GRID = 20;                     // grid cells per side
  const CELL = canvas.width / GRID;    // pixel size of each cell
  const TICK_MS = 110;                 // base speed (ms per move)

  /** @type {{x:number,y:number}[]} */
  let snake;
  /** @type {{x:number,y:number}} */
  let food;
  let dir;          // current direction
  let nextDir;      // queued direction (prevents 180-degree turns mid-tick)
  let score;
  let best = Number(localStorage.getItem('snake-best') || 0);
  let running = false;
  let paused = false;
  let lastTick = 0;
  let rafId = null;

  bestEl.textContent = best;

  function reset() {
    snake = [
      { x: 8, y: 10 },
      { x: 7, y: 10 },
      { x: 6, y: 10 },
    ];
    dir = { x: 1, y: 0 };
    nextDir = dir;
    score = 0;
    scoreEl.textContent = score;
    placeFood();
  }

  function placeFood() {
    while (true) {
      const f = {
        x: Math.floor(Math.random() * GRID),
        y: Math.floor(Math.random() * GRID),
      };
      if (!snake.some(s => s.x === f.x && s.y === f.y)) {
        food = f;
        return;
      }
    }
  }

  function step() {
    // commit queued direction (only if it isn't a direct reversal)
    if ((nextDir.x !== -dir.x || nextDir.y !== -dir.y)) {
      dir = nextDir;
    }

    const head = { x: snake[0].x + dir.x, y: snake[0].y + dir.y };

    // wall collision
    if (head.x < 0 || head.x >= GRID || head.y < 0 || head.y >= GRID) {
      return gameOver();
    }
    // self collision
    if (snake.some(s => s.x === head.x && s.y === head.y)) {
      return gameOver();
    }

    snake.unshift(head);

    if (head.x === food.x && head.y === food.y) {
      score += 1;
      scoreEl.textContent = score;
      if (score > best) {
        best = score;
        localStorage.setItem('snake-best', best);
        bestEl.textContent = best;
      }
      placeFood();
    } else {
      snake.pop();
    }
  }

  function draw() {
    // background grid
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.strokeStyle = 'rgba(255,255,255,0.03)';
    for (let i = 1; i < GRID; i++) {
      ctx.beginPath();
      ctx.moveTo(i * CELL, 0);
      ctx.lineTo(i * CELL, canvas.height);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i * CELL);
      ctx.lineTo(canvas.width, i * CELL);
      ctx.stroke();
    }

    // food
    drawCell(food.x, food.y, '#ef4444', true);

    // snake
    snake.forEach((seg, i) => {
      const color = i === 0 ? '#22c55e' : '#16a34a';
      drawCell(seg.x, seg.y, color);
    });
  }

  function drawCell(x, y, color, circle = false) {
    const px = x * CELL;
    const py = y * CELL;
    ctx.fillStyle = color;
    if (circle) {
      ctx.beginPath();
      ctx.arc(px + CELL / 2, py + CELL / 2, CELL / 2 - 2, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillRect(px + 1, py + 1, CELL - 2, CELL - 2);
    }
  }

  function loop(ts) {
    if (!running) return;
    if (!paused) {
      if (ts - lastTick >= TICK_MS) {
        lastTick = ts;
        step();
      }
      draw();
    }
    rafId = requestAnimationFrame(loop);
  }

  function startGame() {
    reset();
    overlay.classList.add('hidden');
    running = true;
    paused = false;
    lastTick = performance.now();
    cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(loop);
  }

  function gameOver() {
    running = false;
    cancelAnimationFrame(rafId);
    overlayTitle.textContent = 'Game Over';
    overlayMsg.textContent = `You scored ${score}. ${score === best && score > 0 ? 'New best!' : ''}`;
    startBtn.textContent = 'Play Again';
    overlay.classList.remove('hidden');
  }

  function togglePause() {
    if (!running) return;
    paused = !paused;
    if (paused) {
      overlayTitle.textContent = 'Paused';
      overlayMsg.textContent = 'Press space or click resume to continue.';
      startBtn.textContent = 'Resume';
      overlay.classList.remove('hidden');
    } else {
      overlay.classList.add('hidden');
      lastTick = performance.now();
    }
  }

  // Input
  const keyMap = {
    ArrowUp: { x: 0, y: -1 },
    ArrowDown: { x: 0, y: 1 },
    ArrowLeft: { x: -1, y: 0 },
    ArrowRight: { x: 1, y: 0 },
    w: { x: 0, y: -1 }, W: { x: 0, y: -1 },
    s: { x: 0, y: 1 },  S: { x: 0, y: 1 },
    a: { x: -1, y: 0 }, A: { x: -1, y: 0 },
    d: { x: 1, y: 0 },  D: { x: 1, y: 0 },
  };

  window.addEventListener('keydown', (e) => {
    if (e.key === ' ' || e.code === 'Space') {
      e.preventDefault();
      if (!running && overlay.classList.contains('hidden') === false) {
        startGame();
      } else {
        togglePause();
      }
      return;
    }
    const d = keyMap[e.key];
    if (d) {
      e.preventDefault();
      nextDir = d;
    }
  });

  startBtn.addEventListener('click', () => {
    if (paused) {
      togglePause();
    } else {
      startGame();
    }
  });

  // initial paint
  reset();
  draw();
})();
