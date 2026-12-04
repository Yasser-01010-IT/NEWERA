/**
 * « Entropie 2046 » — the casse-briques of the Capgemini défi.
 *
 * The one rule of the brief is « nous voulons casser quelque chose », and the
 * thing we break is this site. The bricks are not a synthetic grid: they are
 * the real blocks of the landing page, read out of the live DOM with
 * `getBoundingClientRect()`. Knock one out and the actual element disappears
 * from the page behind the canvas.
 *
 * It also means something in the museum. `main-idea.md` describes a 2046 whose
 * memory of the present is already fading; here the visitor plays the part of
 * that erosion, and the counter tells them exactly how much of the archive
 * they have destroyed. Everything is restored on exit — the museum is never
 * left broken.
 *
 * Accessibility (the parallel UX défi's theme, and the national subject's
 * requirement):
 *   - fully playable from the keyboard: ← → to move, Espace to launch,
 *     P to pause, Échap to leave;
 *   - a visible close control as well as the Escape key, so the game can never
 *     hijack the page;
 *   - the status line is a live region: score, lives and waves are announced;
 *   - under `prefers-reduced-motion` the ball is slower and debris is off —
 *     the CSS media block alone would not cover canvas drawing.
 */
import { award } from '../casino/engine.js';

/* Which parts of the page are breakable. Order matters only for readability. */
const BRICK_SELECTOR = [
  '.museum-card',
  '.timeline-event',
  '.scenario',
  '.impact-grid article',
  '.chat-message',
  '.chat-suggestions button',
  '.odds-row',
  '.museum-nav .nav-link',
  '.hero-actions > *',
  '.footer-meta span',
  '.museum-footer nav a',
].join(',');

const MIN_BRICK = 26;         // ignore slivers: they are unhittable
const MIN_WAVE = 4;           // a screenful with fewer bricks is not worth playing
const PADDLE_W = 132;
const PADDLE_H = 12;
const BALL_R = 7;
const BASE_SPEED = 430;       // px per second
const LIVES = 3;
const CHIPS_PER_BRICKS = 10;  // see CHIP_REWARDS.demolition

const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)');

const count = (value, noun) => `${value} ${noun}${value > 1 ? 's' : ''}`;

export function createEntropieGame() {
  let overlay = null;
  let canvas = null;
  let context = null;
  let status = null;
  let scoreboard = null;
  let frame = 0;
  let lastTime = 0;
  let running = false;
  let paused = false;
  let launched = false;

  let bricks = [];
  let debris = [];
  let broken = new Set();     // the DOM elements we have hidden
  let paddleX = 0;
  let keyLeft = false;
  let keyRight = false;
  let ball = { x: 0, y: 0, vx: 0, vy: 0 };
  let lives = LIVES;
  let destroyed = 0;
  let wave = 1;
  let chipProgress = 0;

  const speed = () => (reducedMotion?.matches ? BASE_SPEED * 0.62 : BASE_SPEED);

  function announce(message) {
    if (status) status.textContent = message;
  }

  function updateScoreboard() {
    if (!scoreboard) return;
    scoreboard.innerHTML =
      `<span><strong>${destroyed}</strong> effacés</span>`
      + `<span><strong>${bricks.filter(brick => !brick.dead).length}</strong> restants</span>`
      + `<span><strong>${lives}</strong> vies</span>`
      + `<span><strong>${wave}</strong> vague${wave > 1 ? 's' : ''}</span>`;
  }

  /** Read the page and turn every visible, big-enough block into a brick. */
  function buildWave() {
    bricks = [];
    const margin = 90; // keep the paddle lane clear
    for (const element of document.querySelectorAll(BRICK_SELECTOR)) {
      if (broken.has(element)) continue;
      const rect = element.getBoundingClientRect();
      if (rect.width < MIN_BRICK || rect.height < MIN_BRICK) continue;
      if (rect.bottom > innerHeight - margin || rect.top < 0) continue;
      if (rect.right < 0 || rect.left > innerWidth) continue;
      const style = getComputedStyle(element);
      bricks.push({
        element,
        x: rect.left, y: rect.top, w: rect.width, h: rect.height,
        colour: style.borderColor && style.borderColor !== 'rgba(0, 0, 0, 0)' ? style.borderColor : '#55d6ff',
        dead: false,
      });
    }
    updateScoreboard();
    return bricks.length;
  }

  /**
   * Scroll on until a screenful holds enough bricks to be worth playing.
   * The hero is nearly empty, so a naive "next screen" would open the game on
   * a single brick; `MIN_WAVE` keeps every wave playable.
   */
  function findWave(from) {
    const maxScroll = Math.max(0, document.documentElement.scrollHeight - innerHeight);
    for (let top = from; top <= maxScroll + 1; top += innerHeight * 0.62) {
      window.scrollTo({ top: Math.min(top, maxScroll), behavior: 'instant' });
      if (buildWave() >= MIN_WAVE) return true;
    }
    // last resort: accept any screenful that still has something on it
    for (let top = from; top <= maxScroll + 1; top += innerHeight * 0.62) {
      window.scrollTo({ top: Math.min(top, maxScroll), behavior: 'instant' });
      if (buildWave() > 0) return true;
    }
    return false;
  }

  function nextWave() {
    if (!findWave(scrollY + innerHeight * 0.3)) return false;
    wave += 1;
    resetBall();
    announce(`Vague ${wave}. ${count(bricks.length, 'bloc')} à effacer. Espace pour lancer.`);
    return true;
  }

  function resetBall() {
    launched = false;
    paddleX = innerWidth / 2 - PADDLE_W / 2;
    ball.x = innerWidth / 2;
    ball.y = innerHeight - 120;
    ball.vx = 0;
    ball.vy = 0;
  }

  function launch() {
    if (launched) return;
    launched = true;
    const angle = (-70 + Math.random() * 40) * (Math.PI / 180);
    ball.vx = Math.sin(angle) * speed();
    ball.vy = -Math.abs(Math.cos(angle) * speed());
  }

  function breakBrick(brick) {
    brick.dead = true;
    broken.add(brick.element);
    brick.element.classList.add('entropie-broken');
    destroyed += 1;
    chipProgress += 1;
    if (chipProgress >= CHIPS_PER_BRICKS) {
      chipProgress = 0;
      award(1, 'Entropie 2046 — fragments récupérés');
    }
    if (!reducedMotion?.matches) {
      for (let i = 0; i < 9; i += 1) {
        debris.push({
          x: brick.x + Math.random() * brick.w,
          y: brick.y + Math.random() * brick.h,
          vx: (Math.random() - 0.5) * 260,
          vy: (Math.random() - 0.5) * 260 - 60,
          life: 1,
          colour: brick.colour,
        });
      }
    }
    updateScoreboard();

    if (bricks.every(candidate => candidate.dead)) {
      if (!nextWave()) finish(true);
    }
  }

  function loseLife() {
    lives -= 1;
    updateScoreboard();
    if (lives <= 0) { finish(false); return; }
    resetBall();
    announce(`Balle perdue. ${count(lives, 'vie')} restante${lives > 1 ? 's' : ''}. Espace pour relancer.`);
  }

  function finish(won) {
    running = false;
    cancelAnimationFrame(frame);
    announce(won
      ? `Archive effacée : ${count(destroyed, 'bloc')} détruit${destroyed > 1 ? 's' : ''} en ${count(wave, 'vague')}. Échap, ou « Tout restaurer », remet le musée en état.`
      : `Partie terminée. ${count(destroyed, 'bloc')} effacé${destroyed > 1 ? 's' : ''}. Échap, ou « Tout restaurer », remet le musée en état.`);
    overlay?.classList.add('entropie-over');
  }

  function step(time) {
    frame = requestAnimationFrame(step);
    const delta = Math.min(0.034, (time - lastTime) / 1000 || 0);
    lastTime = time;
    if (paused) { draw(); return; }

    /* paddle */
    const paddleSpeed = 760 * delta;
    if (keyLeft) paddleX -= paddleSpeed;
    if (keyRight) paddleX += paddleSpeed;
    paddleX = Math.max(0, Math.min(innerWidth - PADDLE_W, paddleX));

    if (!launched) {
      ball.x = paddleX + PADDLE_W / 2;
      ball.y = innerHeight - 120;
      draw();
      return;
    }

    ball.x += ball.vx * delta;
    ball.y += ball.vy * delta;

    /* walls */
    if (ball.x < BALL_R) { ball.x = BALL_R; ball.vx = Math.abs(ball.vx); }
    if (ball.x > innerWidth - BALL_R) { ball.x = innerWidth - BALL_R; ball.vx = -Math.abs(ball.vx); }
    if (ball.y < BALL_R) { ball.y = BALL_R; ball.vy = Math.abs(ball.vy); }

    /* paddle, with english: where it hits decides the outgoing angle */
    const paddleY = innerHeight - 100;
    if (ball.vy > 0 && ball.y + BALL_R >= paddleY && ball.y - BALL_R <= paddleY + PADDLE_H
        && ball.x >= paddleX - BALL_R && ball.x <= paddleX + PADDLE_W + BALL_R) {
      const offset = (ball.x - (paddleX + PADDLE_W / 2)) / (PADDLE_W / 2);
      const angle = offset * 1.05;
      const magnitude = Math.hypot(ball.vx, ball.vy);
      ball.vx = Math.sin(angle) * magnitude;
      ball.vy = -Math.abs(Math.cos(angle) * magnitude);
      ball.y = paddleY - BALL_R;
    }

    if (ball.y > innerHeight + 40) { loseLife(); return; }

    /* bricks */
    for (const brick of bricks) {
      if (brick.dead) continue;
      if (ball.x + BALL_R < brick.x || ball.x - BALL_R > brick.x + brick.w) continue;
      if (ball.y + BALL_R < brick.y || ball.y - BALL_R > brick.y + brick.h) continue;
      // bounce off the shallower axis of penetration
      const overlapX = Math.min(ball.x + BALL_R - brick.x, brick.x + brick.w - (ball.x - BALL_R));
      const overlapY = Math.min(ball.y + BALL_R - brick.y, brick.y + brick.h - (ball.y - BALL_R));
      if (overlapX < overlapY) ball.vx = -ball.vx; else ball.vy = -ball.vy;
      breakBrick(brick);
      break;
    }

    /* debris */
    for (const piece of debris) {
      piece.x += piece.vx * delta;
      piece.y += piece.vy * delta;
      piece.vy += 420 * delta;
      piece.life -= delta * 1.4;
    }
    debris = debris.filter(piece => piece.life > 0);

    draw();
  }

  function draw() {
    const ratio = Math.min(devicePixelRatio || 1, 2);
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    context.clearRect(0, 0, innerWidth, innerHeight);

    /* outline what is still breakable, so the target is never colour-only */
    for (const brick of bricks) {
      if (brick.dead) continue;
      context.strokeStyle = '#55d6ff';
      context.lineWidth = 1.5;
      context.strokeRect(brick.x, brick.y, brick.w, brick.h);
      context.fillStyle = 'rgba(85,214,255,.07)';
      context.fillRect(brick.x, brick.y, brick.w, brick.h);
    }

    for (const piece of debris) {
      context.globalAlpha = Math.max(piece.life, 0);
      context.fillStyle = piece.colour;
      context.fillRect(piece.x, piece.y, 3, 3);
    }
    context.globalAlpha = 1;

    const paddleY = innerHeight - 100;
    context.fillStyle = '#55d6ff';
    context.fillRect(paddleX, paddleY, PADDLE_W, PADDLE_H);

    context.beginPath();
    context.arc(ball.x, ball.y, BALL_R, 0, Math.PI * 2);
    context.fillStyle = '#ffffff';
    context.fill();

    if (!launched && running) {
      context.fillStyle = 'rgba(255,255,255,.75)';
      context.font = '500 13px "DM Sans", sans-serif';
      context.textAlign = 'center';
      context.fillText('Espace pour lancer · ← → pour déplacer · Échap pour sortir', innerWidth / 2, innerHeight - 56);
    }
    if (paused) {
      context.fillStyle = 'rgba(8,15,37,.78)';
      context.fillRect(0, 0, innerWidth, innerHeight);
      context.fillStyle = '#ffffff';
      context.font = '600 24px Syne, sans-serif';
      context.textAlign = 'center';
      context.fillText('PAUSE — P pour reprendre', innerWidth / 2, innerHeight / 2);
    }
  }

  function sizeCanvas() {
    const ratio = Math.min(devicePixelRatio || 1, 2);
    canvas.width = innerWidth * ratio;
    canvas.height = innerHeight * ratio;
    canvas.style.width = `${innerWidth}px`;
    canvas.style.height = `${innerHeight}px`;
  }

  /* --- input ------------------------------------------------------------- */
  const onKeyDown = event => {
    if (!running && event.key !== 'Escape') return;
    switch (event.key) {
      case 'ArrowLeft': keyLeft = true; event.preventDefault(); break;
      case 'ArrowRight': keyRight = true; event.preventDefault(); break;
      case ' ': case 'Spacebar': launch(); event.preventDefault(); break;
      case 'p': case 'P': paused = !paused; announce(paused ? 'Jeu en pause.' : 'Reprise.'); break;
      case 'Escape': stop(); break;
      default: break;
    }
  };
  const onKeyUp = event => {
    if (event.key === 'ArrowLeft') keyLeft = false;
    if (event.key === 'ArrowRight') keyRight = false;
  };
  const onPointerMove = event => { paddleX = event.clientX - PADDLE_W / 2; };
  const onPointerDown = () => launch();
  const onWheel = event => event.preventDefault();   // the game owns the scroll
  const onResize = () => { sizeCanvas(); buildWave(); resetBall(); };

  /* --- lifecycle --------------------------------------------------------- */
  function start() {
    if (running) return;
    overlay = document.createElement('div');
    overlay.className = 'entropie-overlay';
    overlay.innerHTML = `
      <canvas class="entropie-canvas"></canvas>
      <div class="entropie-hud">
        <div class="entropie-title">
          <strong>ENTROPIE 2046</strong>
          <span>la mémoire du musée s’efface</span>
        </div>
        <div class="entropie-score" id="entropie-score"></div>
        <div class="entropie-actions">
          <button type="button" id="entropie-pause">Pause <kbd>P</kbd></button>
          <button type="button" id="entropie-quit">Tout restaurer <kbd>Échap</kbd></button>
        </div>
      </div>
      <p class="entropie-status" id="entropie-status" role="status" aria-live="polite"></p>
    `;
    document.body.append(overlay);
    document.body.classList.add('entropie-active');

    canvas = overlay.querySelector('.entropie-canvas');
    context = canvas.getContext('2d');
    status = overlay.querySelector('#entropie-status');
    scoreboard = overlay.querySelector('#entropie-score');
    sizeCanvas();

    lives = LIVES;
    destroyed = 0;
    wave = 1;
    chipProgress = 0;
    broken = new Set();
    debris = [];
    paused = false;
    running = true;

    findWave(0);
    resetBall();

    addEventListener('keydown', onKeyDown);
    addEventListener('keyup', onKeyUp);
    addEventListener('resize', onResize);
    overlay.addEventListener('pointermove', onPointerMove);
    overlay.addEventListener('pointerdown', onPointerDown);
    overlay.addEventListener('wheel', onWheel, { passive: false });
    overlay.querySelector('#entropie-pause').addEventListener('click', () => {
      paused = !paused;
      announce(paused ? 'Jeu en pause.' : 'Reprise.');
    });
    overlay.querySelector('#entropie-quit').addEventListener('click', stop);
    overlay.querySelector('#entropie-quit').focus();

    announce(`${count(bricks.length, 'bloc')} de cette page ${bricks.length > 1 ? 'sont devenus des briques' : 'est devenu une brique'}. Espace pour lancer, ← → pour déplacer, Échap pour tout restaurer.`);
    lastTime = performance.now();
    frame = requestAnimationFrame(step);
  }

  /** Leave, and put the museum back exactly as it was. */
  function stop() {
    if (!overlay) return;
    cancelAnimationFrame(frame);
    running = false;
    removeEventListener('keydown', onKeyDown);
    removeEventListener('keyup', onKeyUp);
    removeEventListener('resize', onResize);
    for (const element of broken) element.classList.remove('entropie-broken');
    broken.clear();
    overlay.remove();
    overlay = null;
    document.body.classList.remove('entropie-active');
    document.getElementById('entropie-start')?.focus();
  }

  return { start, stop, get running() { return running; } };
}
