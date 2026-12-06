/* =========================================================
   PATTERN REACTOR — Core Canvas 2D Engine & State Manager
   ========================================================= */
(function () {
  'use strict';

  const STORAGE_KEY = 'pattern_reactor_save_v1';

  const STATES = {
    MENU: 'MENU',
    LEVEL_SELECT: 'LEVEL_SELECT',
    INSTRUCTIONS: 'INSTRUCTIONS',
    SETTINGS: 'SETTINGS',
    PLAYING: 'PLAYING',
    PAUSED: 'PAUSED',
    LEVEL_COMPLETED: 'LEVEL_COMPLETED',
    GAME_OVER: 'GAME_OVER',
    GAME_COMPLETED: 'GAME_COMPLETED'
  };

  // ==================== DOM REFERENCES ====================
  const appShell = document.getElementById('app');
  const canvas = document.getElementById('game-canvas');
  const ctx = canvas.getContext('2d');
  const screenFx = document.getElementById('screen-fx');

  const hudEl = document.getElementById('hud');
  const gameplayUiEl = document.getElementById('gameplay-ui');

  const screens = {
    MENU: document.getElementById('screen-menu'),
    LEVEL_SELECT: document.getElementById('screen-levels'),
    INSTRUCTIONS: document.getElementById('screen-instructions'),
    SETTINGS: document.getElementById('screen-settings'),
    PAUSED: document.getElementById('screen-pause'),
    LEVEL_COMPLETED: document.getElementById('screen-level-complete'),
    GAME_OVER: document.getElementById('screen-game-over'),
    GAME_COMPLETED: document.getElementById('screen-game-complete')
  };

  const hudLevel = document.getElementById('hud-level');
  const hudScore = document.getElementById('hud-score');
  const hudStreak = document.getElementById('hud-streak');
  const hudStabilityText = document.getElementById('hud-stability-text');
  const hudStabilityBar = document.getElementById('hud-stability-bar');
  const hudPatterns = document.getElementById('hud-patterns');
  const hudMistakes = document.getElementById('hud-mistakes');
  const hudTimer = document.getElementById('hud-timer');
  const btnHudSound = document.getElementById('btn-hud-sound');

  const levelTitleBadge = document.getElementById('level-title-badge');
  const levelInstructionText = document.getElementById('level-instruction-text');
  const targetTabsEl = document.getElementById('target-tabs');
  const patternHintEl = document.getElementById('pattern-hint');
  const patternSequenceEl = document.getElementById('pattern-sequence');
  const choicesPanelEl = document.getElementById('choices-panel');

  const menuBestScore = document.getElementById('menu-best-score');
  const btnMenuSound = document.getElementById('btn-menu-sound');
  const btnSettingSound = document.getElementById('btn-setting-sound');
  const btnSettingShake = document.getElementById('btn-setting-shake');
  const levelGridEl = document.getElementById('level-grid');

  // ==================== SAVE DATA ====================
  function loadSave() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        return {
          bestScore: Number(parsed.bestScore) || 0,
          unlockedLevel: Math.min(8, Math.max(1, Number(parsed.unlockedLevel) || 1)),
          completedLevels: Array.isArray(parsed.completedLevels) ? parsed.completedLevels : [],
          soundEnabled: parsed.soundEnabled !== false,
          shakeEnabled: parsed.shakeEnabled !== false
        };
      }
    } catch (_) { }
    return {
      bestScore: 0,
      unlockedLevel: 1,
      completedLevels: [],
      soundEnabled: true,
      shakeEnabled: true
    };
  }

  let saveData = loadSave();

  function persistSave() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(saveData));
    } catch (_) { }
  }

  // ==================== GAME STATE ====================
  let gameState = STATES.MENU;
  let currentLevelIndex = 0;
  let totalScore = 0;
  let levelScore = 0;
  let streak = 0;
  let stability = 100;
  let timeRemaining = 90;
  let mistakesLeft = 5;
  let mistakesMade = 0;
  let patternsCompleted = 0;

  let targets = []; // Simultaneous pattern targets
  let activeTargetIndex = 0;

  // Canvas & Entities
  let width = window.innerWidth;
  let height = window.innerHeight;
  let dpr = Math.min(window.devicePixelRatio || 1, 2);

  let cores = [];
  let obstacles = [];
  let hazards = [];
  let particles = [];
  let shockwaves = [];

  const pointer = { x: -999, y: -999, active: false, hitCooldown: 0 };
  let meltdownTimer = 0;
  let transitionPulse = 0;
  let lastFrameTime = performance.now();

  // ==================== CANVAS RESIZE ====================
  function resizeCanvas() {
    width = window.innerWidth;
    height = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    if (gameState === STATES.PLAYING || gameState === STATES.PAUSED) {
      layoutCores();
    } else {
      layoutMenuCore();
    }
  }

  window.addEventListener('resize', resizeCanvas);

  function layoutMenuCore() {
    cores = [{
      x: width / 2,
      y: height / 2,
      radius: Math.min(width, height) * 0.14,
      angle: 0,
      pulse: 0,
      label: 'CORE'
    }];
  }

  function layoutCores() {
    const cfg = window.REACTOR_LEVELS[currentLevelIndex];
    const cy = height * 0.41;
    const count = cfg.coreCount || 1;
    const baseR = Math.min(width, height) * (count === 1 ? 0.115 : count === 2 ? 0.088 : 0.075);

    cores = [];
    if (count === 1) {
      cores.push({ x: width / 2, y: cy, radius: baseR, angle: 0, pulse: 0, label: 'CORE A' });
    } else if (count === 2) {
      const offset = Math.min(width * 0.2, 190);
      cores.push({ x: width / 2 - offset, y: cy, radius: baseR, angle: 0, pulse: 0, label: 'CORE A' });
      cores.push({ x: width / 2 + offset, y: cy, radius: baseR, angle: 1.2, pulse: 0, label: 'CORE B' });
    } else {
      const offset = Math.min(width * 0.24, 240);
      cores.push({ x: width / 2 - offset, y: cy + 14, radius: baseR, angle: 0, pulse: 0, label: 'CORE A' });
      cores.push({ x: width / 2, y: cy - 36, radius: baseR, angle: 1.0, pulse: 0, label: 'CORE B' });
      cores.push({ x: width / 2 + offset, y: cy + 14, radius: baseR, angle: 2.1, pulse: 0, label: 'CORE C' });
    }
  }

  // ==================== STATE TRANSITIONS ====================
  function setState(newState) {
    gameState = newState;

    Object.values(screens).forEach(el => el.classList.add('hidden'));
    hudEl.classList.add('hidden');
    gameplayUiEl.classList.add('hidden');

    if (newState === STATES.PLAYING) {
      hudEl.classList.remove('hidden');
      gameplayUiEl.classList.remove('hidden');
      window.ReactorAudio.startHum();
    } else if (newState === STATES.PAUSED) {
      hudEl.classList.remove('hidden');
      screens.PAUSED.classList.remove('hidden');
      window.ReactorAudio.stopHum();
    } else {
      window.ReactorAudio.stopHum();
      if (screens[newState]) {
        screens[newState].classList.remove('hidden');
      }
    }

    if (newState === STATES.MENU) {
      layoutMenuCore();
      syncSoundButtons();
      menuBestScore.textContent = saveData.bestScore.toLocaleString();
    } else if (newState === STATES.LEVEL_SELECT) {
      renderLevelSelect();
    } else if (newState === STATES.SETTINGS) {
      syncSettingsUI();
    }
  }

  // ==================== LEVEL INITIALIZATION ====================
  function startLevel(levelIdx, keepTotalScore = false) {
    currentLevelIndex = levelIdx;
    const cfg = window.REACTOR_LEVELS[levelIdx];

    if (!keepTotalScore) {
      totalScore = 0;
    }
    levelScore = 0;
    streak = 0;
    stability = 100;
    timeRemaining = cfg.timeLimit;
    mistakesLeft = cfg.maxMistakes;
    mistakesMade = 0;
    patternsCompleted = 0;
    meltdownTimer = 0;
    transitionPulse = 1.0;

    particles = [];
    shockwaves = [];
    pointer.hitCooldown = 0;

    layoutCores();
    spawnObstaclesAndHazards(cfg);
    initTargets(cfg);

    levelTitleBadge.textContent = `LEVEL ${cfg.id} — ${cfg.name.toUpperCase()}`;
    levelInstructionText.textContent = cfg.instruction;

    updateHUD();
    renderTargetTabs();
    renderActivePattern();
    setState(STATES.PLAYING);
  }

  function initTargets(cfg) {
    targets = [];
    const count = cfg.simultaneousTargets;
    for (let i = 0; i < count; i++) {
      targets.push({
        id: i,
        label: cfg.coreCount > 1 ? `CORE ${String.fromCharCode(65 + i)}` : `CHANNEL ${i + 1}`,
        puzzle: window.PatternEngine.generatePuzzle(cfg.patternTypes, cfg.choiceCount, cfg.allowMiddleMissing),
        solved: false,
        age: 0
      });
    }
    activeTargetIndex = 0;
  }

  function spawnObstaclesAndHazards(cfg) {
    obstacles = [];
    hazards = [];
    const arenaTop = 95;
    const arenaBottom = height - 230;
    const arenaH = Math.max(180, arenaBottom - arenaTop);

    // Static obstacles (armored containment pylons)
    for (let i = 0; i < cfg.staticObstacles; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const ox = width / 2 + side * (width * 0.27 + (i * 22));
      const oy = arenaTop + arenaH * (0.28 + (i % 3) * 0.24);
      obstacles.push({
        x: Math.max(40, Math.min(width - 96, ox - 28)),
        y: Math.max(arenaTop + 10, Math.min(arenaBottom - 56, oy - 22)),
        w: 56,
        h: 44
      });
    }

    // Moving plasma hazards
    for (let i = 0; i < cfg.movingHazards; i++) {
      const angle = (Math.PI * 2 * i) / Math.max(1, cfg.movingHazards) + 0.4;
      const speed = cfg.hazardSpeed;
      hazards.push({
        kind: 'orb',
        x: width * (0.2 + 0.6 * ((i + 0.5) / Math.max(1, cfg.movingHazards))),
        y: arenaTop + 40 + (i % 2) * (arenaH * 0.5),
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        radius: 15,
        rot: 0
      });
    }

    // Rotating orbital hazards
    for (let i = 0; i < cfg.rotatingHazards; i++) {
      const core = cores[i % cores.length];
      hazards.push({
        kind: 'rotor',
        cx: core.x,
        cy: core.y,
        orbitRadius: core.radius + 58 + i * 26,
        orbitAngle: i * Math.PI,
        orbitSpeed: (i % 2 === 0 ? 1 : -1) * (1.45 + cfg.id * 0.12),
        x: core.x,
        y: core.y,
        radius: 14,
        rot: 0
      });
    }
  }

  // ==================== PATTERN UI RENDERING ====================
  function renderTargetTabs() {
    if (targets.length <= 1) {
      targetTabsEl.classList.add('hidden');
      targetTabsEl.innerHTML = '';
      return;
    }
    targetTabsEl.classList.remove('hidden');
    targetTabsEl.innerHTML = targets
      .map((t, idx) => {
        const cls = [
          'target-tab',
          idx === activeTargetIndex ? 'active' : '',
          t.solved ? 'solved' : ''
        ].filter(Boolean).join(' ');
        const status = t.solved ? ' ✓' : '';
        return `<button class="${cls}" data-target-idx="${idx}">${t.label}${status}</button>`;
      })
      .join('');

    targetTabsEl.querySelectorAll('.target-tab').forEach(btn => {
      btn.addEventListener('click', () => {
        window.ReactorAudio.playClick();
        activeTargetIndex = Number(btn.dataset.targetIdx);
        renderTargetTabs();
        renderActivePattern();
      });
    });
  }

  function renderActivePattern() {
    const target = targets[activeTargetIndex];
    if (!target) return;

    const puzzle = target.puzzle;
    patternHintEl.textContent = `${target.label}: ${puzzle.hint}`;

    patternSequenceEl.innerHTML = puzzle.sequence
      .map((tok, idx) => {
        if (idx === puzzle.missingIndex) {
          return `<div class="pattern-slot missing">?</div>`;
        }
        return `<div class="pattern-slot">${window.PatternEngine.renderTokenHTML(tok)}</div>`;
      })
      .join('');

    choicesPanelEl.innerHTML = puzzle.choices
      .map((choice, idx) => {
        return `<button class="choice-btn" data-choice-idx="${idx}" aria-label="Choice ${idx + 1}">
          <span class="choice-key">${idx + 1}</span>
          ${window.PatternEngine.renderTokenHTML(choice)}
        </button>`;
      })
      .join('');

    choicesPanelEl.querySelectorAll('.choice-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        handleChoiceSelection(Number(btn.dataset.choiceIdx));
      });
    });
  }

  // ==================== ANSWER HANDLING & SCORING ====================
  function handleChoiceSelection(choiceIdx) {
    if (gameState !== STATES.PLAYING) return;
    const target = targets[activeTargetIndex];
    if (!target || target.solved) return;

    const chosen = target.puzzle.choices[choiceIdx];
    if (!chosen) return;

    const cfg = window.REACTOR_LEVELS[currentLevelIndex];
    const chosenKey = window.PatternEngine.tokenKey(chosen);

    if (chosenKey === target.puzzle.answerKey) {
      // CORRECT ANSWER
      window.ReactorAudio.playCorrect();
      triggerFlash('fx-success');

      streak++;
      const streakBonus = (streak - 1) * 20;
      const earned = 100 + streakBonus;
      levelScore += earned;
      totalScore += earned;

      stability = Math.min(100, stability + 12);
      patternsCompleted++;

      const activeCore = cores[activeTargetIndex % cores.length] || cores[0];
      if (activeCore) {
        activeCore.pulse = 1.0;
        spawnParticles(activeCore.x, activeCore.y, '#22c55e', 24);
        shockwaves.push({ x: activeCore.x, y: activeCore.y, r: activeCore.radius, maxR: activeCore.radius * 2.4, color: '#22c55e', alpha: 0.9 });
      }

      // Check if all patterns in level are completed
      if (patternsCompleted >= cfg.patternsRequired) {
        completeLevel();
        return;
      }

      // Replace solved target or advance to next unsolved simultaneous target
      const remainingNeeded = cfg.patternsRequired - patternsCompleted;
      const unsolvedCount = targets.filter((t, i) => i !== activeTargetIndex && !t.solved).length;

      if (remainingNeeded > unsolvedCount) {
        target.puzzle = window.PatternEngine.generatePuzzle(cfg.patternTypes, cfg.choiceCount, cfg.allowMiddleMissing);
        target.age = 0;
      } else {
        target.solved = true;
        const nextIdx = targets.findIndex(t => !t.solved);
        if (nextIdx !== -1) activeTargetIndex = nextIdx;
      }

      renderTargetTabs();
      renderActivePattern();
    } else {
      // INCORRECT ANSWER
      window.ReactorAudio.playIncorrect();
      triggerFlash('fx-error');
      triggerShake();

      streak = 0;
      levelScore = Math.max(0, levelScore - 25);
      totalScore = Math.max(0, totalScore - 25);
      stability = Math.max(0, stability - 18);
      mistakesMade++;
      mistakesLeft = Math.max(0, mistakesLeft - 1);

      const activeCore = cores[activeTargetIndex % cores.length] || cores[0];
      if (activeCore) {
        spawnParticles(activeCore.x, activeCore.y, '#ef4444', 20);
      }

      if (stability <= 0) {
        triggerGameOver('Reactor stability dropped to 0%.');
        return;
      }
      if (mistakesLeft <= 0) {
        triggerGameOver('Maximum containment mistakes exceeded.');
        return;
      }
    }

    updateHUD();
  }

  function completeLevel() {
    window.ReactorAudio.playLevelComplete();
    const cfg = window.REACTOR_LEVELS[currentLevelIndex];

    const timeBonus = Math.round(timeRemaining * 5);
    const perfectBonus = mistakesMade === 0 ? 250 : 0;
    const bonusTotal = timeBonus + perfectBonus;

    levelScore += bonusTotal;
    totalScore += bonusTotal;

    if (totalScore > saveData.bestScore) {
      saveData.bestScore = totalScore;
    }
    if (!saveData.completedLevels.includes(cfg.id)) {
      saveData.completedLevels.push(cfg.id);
    }
    if (cfg.id < 8 && saveData.unlockedLevel < cfg.id + 1) {
      saveData.unlockedLevel = cfg.id + 1;
    }
    persistSave();

    if (cfg.id === 8) {
      document.getElementById('gc-score').textContent = totalScore.toLocaleString();
      document.getElementById('gc-best').textContent = saveData.bestScore.toLocaleString();
      setState(STATES.GAME_COMPLETED);
    } else {
      document.getElementById('lc-title').textContent = `LEVEL ${cfg.id} COMPLETE`;
      document.getElementById('lc-score').textContent = levelScore.toLocaleString();
      document.getElementById('lc-time-bonus').textContent = `+${timeBonus}`;
      document.getElementById('lc-perfect-bonus').textContent = `+${perfectBonus}`;
      document.getElementById('lc-stability').textContent = `${Math.round(stability)}%`;
      setState(STATES.LEVEL_COMPLETED);
    }
  }

  function triggerGameOver(reason) {
    window.ReactorAudio.playMeltdown();
    triggerFlash('fx-meltdown');
    triggerShake();
    meltdownTimer = 1.0;

    cores.forEach(c => {
      spawnParticles(c.x, c.y, '#f97316', 45);
      shockwaves.push({ x: c.x, y: c.y, r: c.radius, maxR: c.radius * 4, color: '#ef4444', alpha: 1 });
    });

    if (totalScore > saveData.bestScore) {
      saveData.bestScore = totalScore;
      persistSave();
    }

    document.getElementById('go-reason').textContent = reason;
    document.getElementById('go-score').textContent = totalScore.toLocaleString();
    document.getElementById('go-best').textContent = saveData.bestScore.toLocaleString();
    setState(STATES.GAME_OVER);
  }

  // ==================== HUD & VISUAL FX HELPERS ====================
  function updateHUD() {
    const cfg = window.REACTOR_LEVELS[currentLevelIndex];
    hudLevel.textContent = `${cfg.id} / 8`;
    hudScore.textContent = totalScore.toLocaleString();
    hudStreak.textContent = `${streak}x`;
    hudPatterns.textContent = `${patternsCompleted} / ${cfg.patternsRequired}`;
    hudMistakes.textContent = `${mistakesLeft}`;

    const mins = Math.floor(Math.max(0, timeRemaining) / 60);
    const secs = Math.floor(Math.max(0, timeRemaining) % 60);
    hudTimer.textContent = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
    hudTimer.style.color = timeRemaining <= 12 ? '#f87171' : '#e2e8f0';

    const pct = Math.max(0, Math.min(100, Math.round(stability)));
    hudStabilityText.textContent = `${pct}%`;
    hudStabilityBar.style.width = `${pct}%`;
    hudStabilityBar.classList.remove('warn', 'critical');
    if (pct <= 30) {
      hudStabilityBar.classList.add('critical');
    } else if (pct <= 60) {
      hudStabilityBar.classList.add('warn');
    }
  }

  function triggerFlash(cls) {
    screenFx.className = `screen-fx ${cls}`;
    setTimeout(() => {
      screenFx.className = 'screen-fx';
    }, 240);
  }

  function triggerShake() {
    if (!saveData.shakeEnabled) return;
    appShell.classList.remove('shake');
    void appShell.offsetWidth;
    appShell.classList.add('shake');
  }

  function spawnParticles(x, y, color, count) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 40 + Math.random() * 180;
      particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        life: 0.45 + Math.random() * 0.45,
        maxLife: 0.9,
        size: 2 + Math.random() * 3.5,
        color
      });
    }
  }

  // ==================== COLLISION DETECTION ====================
  function circleRectCollide(cx, cy, cr, rx, ry, rw, rh) {
    const closestX = Math.max(rx, Math.min(cx, rx + rw));
    const closestY = Math.max(ry, Math.min(cy, ry + rh));
    const dx = cx - closestX;
    const dy = cy - closestY;
    return dx * dx + dy * dy < cr * cr;
  }

  function circleCircleCollide(x1, y1, r1, x2, y2, r2) {
    const dx = x1 - x2;
    const dy = y1 - y2;
    const r = r1 + r2;
    return dx * dx + dy * dy < r * r;
  }

  // ==================== MAIN UPDATE & RENDER LOOP ====================
  function update(dt) {
    if (transitionPulse > 0) transitionPulse = Math.max(0, transitionPulse - dt * 1.5);

    // Ambient particles
    if (Math.random() < 0.32 && cores.length > 0) {
      const c = cores[Math.floor(Math.random() * cores.length)];
      const a = Math.random() * Math.PI * 2;
      const r = c.radius + 10 + Math.random() * 25;
      particles.push({
        x: c.x + Math.cos(a) * r,
        y: c.y + Math.sin(a) * r,
        vx: Math.cos(a) * 18,
        vy: Math.sin(a) * 18 - 12,
        life: 0.8,
        maxLife: 0.8,
        size: 2,
        color: stability < 35 ? '#f97316' : '#00f0ff'
      });
    }

    // Update cores rotation & pulse
    cores.forEach((c, idx) => {
      c.angle += dt * (0.8 + idx * 0.25) * (stability < 35 ? 1.8 : 1);
      if (c.pulse > 0) c.pulse = Math.max(0, c.pulse - dt * 2.2);
    });

    // Update particles
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
      if (p.life <= 0) particles.splice(i, 1);
    }

    // Update shockwaves
    for (let i = shockwaves.length - 1; i >= 0; i--) {
      const s = shockwaves[i];
      s.r += (s.maxR - s.r) * dt * 4.5;
      s.alpha -= dt * 1.6;
      if (s.alpha <= 0) shockwaves.splice(i, 1);
    }

    if (gameState !== STATES.PLAYING) return;

    const cfg = window.REACTOR_LEVELS[currentLevelIndex];

    // Countdown & stability drain
    timeRemaining -= dt;
    stability -= cfg.stabilityDrainPerSec * dt;

    if (stability <= 30 || timeRemaining <= 10) {
      window.ReactorAudio.playWarning();
      if (stability <= 25 && Math.random() < dt * 1.5) {
        triggerShake();
      }
    }

    if (timeRemaining <= 0) {
      timeRemaining = 0;
      updateHUD();
      triggerGameOver('Containment timer expired!');
      return;
    }
    if (stability <= 0) {
      stability = 0;
      updateHUD();
      triggerGameOver('Reactor stability reached 0%.');
      return;
    }

    // Changing pattern sequences mechanic (Levels 4 & 8)
    if (cfg.changingPatterns) {
      targets.forEach((t, idx) => {
        if (t.solved) return;
        t.age += dt;
        if (t.age >= 13) {
          t.age = 0;
          t.puzzle = window.PatternEngine.generatePuzzle(cfg.patternTypes, cfg.choiceCount, cfg.allowMiddleMissing);
          if (idx === activeTargetIndex) {
            renderActivePattern();
          }
        }
      });
    }

    // Update hazards & collisions
    const arenaTop = 86;
    const arenaBottom = Math.max(arenaTop + 140, height - 220);
    if (pointer.hitCooldown > 0) pointer.hitCooldown = Math.max(0, pointer.hitCooldown - dt);

    hazards.forEach(h => {
      h.rot += dt * 3.5;
      if (h.kind === 'orb') {
        h.x += h.vx * dt;
        h.y += h.vy * dt;

        if (h.x - h.radius < 24) { h.x = 24 + h.radius; h.vx *= -1; }
        if (h.x + h.radius > width - 24) { h.x = width - 24 - h.radius; h.vx *= -1; }
        if (h.y - h.radius < arenaTop) { h.y = arenaTop + h.radius; h.vy *= -1; }
        if (h.y + h.radius > arenaBottom) { h.y = arenaBottom - h.radius; h.vy *= -1; }

        // Bounce off static obstacles
        obstacles.forEach(o => {
          if (circleRectCollide(h.x, h.y, h.radius, o.x, o.y, o.w, o.h)) {
            const cx = o.x + o.w / 2;
            const cy = o.y + o.h / 2;
            if (Math.abs(h.x - cx) / o.w > Math.abs(h.y - cy) / o.h) {
              h.vx *= -1;
            } else {
              h.vy *= -1;
            }
            spawnParticles(h.x, h.y, '#00f0ff', 5);
          }
        });
      } else if (h.kind === 'rotor') {
        h.orbitAngle += h.orbitSpeed * dt;
        h.x = h.cx + Math.cos(h.orbitAngle) * h.orbitRadius;
        h.y = h.cy + Math.sin(h.orbitAngle) * h.orbitRadius;
      }

      // Pointer / Stabilizer Probe collision
      if (pointer.active && pointer.hitCooldown <= 0 && pointer.y < arenaBottom) {
        if (circleCircleCollide(pointer.x, pointer.y, 12, h.x, h.y, h.radius)) {
          pointer.hitCooldown = 1.1;
          stability = Math.max(0, stability - 7);
          window.ReactorAudio.playHazardHit();
          triggerFlash('fx-error');
          triggerShake();
          spawnParticles(pointer.x, pointer.y, '#f97316', 16);
        }
      }
    });

    updateHUD();
  }

  function render() {
    ctx.clearRect(0, 0, width, height);

    // Background futuristic grid
    ctx.save();
    ctx.strokeStyle = 'rgba(0, 240, 255, 0.05)';
    ctx.lineWidth = 1;
    const grid = 48;
    for (let x = 0; x < width; x += grid) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();
    }
    for (let y = 0; y < height; y += grid) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }
    ctx.restore();

    // Draw energy conduits between multiple cores
    if (cores.length > 1) {
      ctx.save();
      ctx.strokeStyle = 'rgba(59, 130, 246, 0.35)';
      ctx.lineWidth = 3;
      ctx.setLineDash([8, 8]);
      ctx.beginPath();
      cores.forEach((c, i) => {
        if (i === 0) ctx.moveTo(c.x, c.y);
        else ctx.lineTo(c.x, c.y);
      });
      if (cores.length === 3) ctx.closePath();
      ctx.stroke();
      ctx.restore();
    }

    // Draw Reactor Cores
    cores.forEach((c, idx) => {
      const isSelected = gameState === STATES.PLAYING && idx === activeTargetIndex % cores.length;
      const coreColor = gameState === STATES.GAME_OVER
        ? '#ef4444'
        : stability < 30
          ? '#ef4444'
          : stability < 60
            ? '#f97316'
            : '#00f0ff';

      const r = c.radius * (1 + c.pulse * 0.16);

      // Outer glow
      const grad = ctx.createRadialGradient(c.x, c.y, r * 0.2, c.x, c.y, r * 1.9);
      grad.addColorStop(0, `${coreColor}66`);
      grad.addColorStop(0.5, `${coreColor}22`);
      grad.addColorStop(1, 'transparent');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(c.x, c.y, r * 1.9, 0, Math.PI * 2);
      ctx.fill();

      // Rotating containment rings
      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.rotate(c.angle);
      ctx.strokeStyle = isSelected ? '#ffffff' : coreColor;
      ctx.lineWidth = isSelected ? 3 : 2;
      ctx.setLineDash([16, 10]);
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.28, 0, Math.PI * 2);
      ctx.stroke();

      ctx.rotate(-c.angle * 2.1);
      ctx.strokeStyle = '#a855f7';
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 12]);
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.52, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // Inner plasma sphere
      const innerGrad = ctx.createRadialGradient(c.x - r * 0.25, c.y - r * 0.25, r * 0.1, c.x, c.y, r);
      innerGrad.addColorStop(0, '#ffffff');
      innerGrad.addColorStop(0.35, coreColor);
      innerGrad.addColorStop(1, '#09142c');
      ctx.fillStyle = innerGrad;
      ctx.beginPath();
      ctx.arc(c.x, c.y, r, 0, Math.PI * 2);
      ctx.fill();

      if (gameState === STATES.PLAYING && cores.length > 1) {
        ctx.fillStyle = isSelected ? '#00f0ff' : '#94a3b8';
        ctx.font = 'bold 12px Consolas, monospace';
        ctx.textAlign = 'center';
        ctx.fillText(c.label, c.x, c.y + r * 1.85);
      }
    });

    // Draw Static Obstacles (armored containment pylons)
    if (gameState === STATES.PLAYING || gameState === STATES.PAUSED) {
      obstacles.forEach(o => {
        ctx.save();
        ctx.fillStyle = 'rgba(15, 27, 56, 0.9)';
        ctx.strokeStyle = '#3b82f6';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(o.x, o.y, o.w, o.h, 8);
        ctx.fill();
        ctx.stroke();

        // Hazard stripe accent
        ctx.fillStyle = 'rgba(0, 240, 255, 0.35)';
        ctx.fillRect(o.x + 8, o.y + o.h / 2 - 2, o.w - 16, 4);
        ctx.restore();
      });

      // Draw Moving & Rotating Hazards
      hazards.forEach(h => {
        ctx.save();
        ctx.translate(h.x, h.y);
        ctx.rotate(h.rot);

        // Glow
        const hg = ctx.createRadialGradient(0, 0, 2, 0, 0, h.radius * 1.8);
        hg.addColorStop(0, 'rgba(249, 115, 22, 0.9)');
        hg.addColorStop(1, 'transparent');
        ctx.fillStyle = hg;
        ctx.beginPath();
        ctx.arc(0, 0, h.radius * 1.8, 0, Math.PI * 2);
        ctx.fill();

        // Sprite-like spiked energy core
        ctx.fillStyle = h.kind === 'rotor' ? '#ef4444' : '#f97316';
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        for (let i = 0; i < 8; i++) {
          const ang = (i * Math.PI) / 4;
          const rad = i % 2 === 0 ? h.radius : h.radius * 0.52;
          if (i === 0) ctx.moveTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
          else ctx.lineTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      });

      // Draw player stabilizer probe reticle
      if (pointer.active && pointer.y < height - 210) {
        ctx.save();
        ctx.strokeStyle = pointer.hitCooldown > 0 ? '#ef4444' : '#00f0ff';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(pointer.x, pointer.y, 12, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }

    // Shockwaves
    shockwaves.forEach(s => {
      ctx.save();
      ctx.strokeStyle = s.color;
      ctx.globalAlpha = Math.max(0, s.alpha);
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    });

    // Particles
    particles.forEach(p => {
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });

    // Level Transition Pulse Overlay
    if (transitionPulse > 0) {
      ctx.save();
      ctx.fillStyle = `rgba(0, 240, 255, ${transitionPulse * 0.16})`;
      ctx.fillRect(0, 0, width, height);
      ctx.restore();
    }
  }

  function loop(now) {
    const dt = Math.min(0.05, (now - lastFrameTime) / 1000);
    lastFrameTime = now;
    update(dt);
    render();
    requestAnimationFrame(loop);
  }

  // ==================== LEVEL SELECT & SETTINGS UI ====================
  function renderLevelSelect() {
    levelGridEl.innerHTML = window.REACTOR_LEVELS.map((lvl, idx) => {
      const unlocked = lvl.id <= saveData.unlockedLevel;
      const completed = saveData.completedLevels.includes(lvl.id);
      const cls = ['level-card', unlocked ? '' : 'locked', completed ? 'completed' : ''].filter(Boolean).join(' ');
      const icon = !unlocked ? '🔒' : completed ? '✅' : '⚡';

      return `<div class="${cls}" data-level-idx="${idx}">
        <div class="level-card-top">
          <span class="level-num">SECTOR 0${lvl.id}</span>
          <span class="level-status-icon">${icon}</span>
        </div>
        <div class="level-card-name">${lvl.name}</div>
        <span class="level-diff">${lvl.difficulty}</span>
      </div>`;
    }).join('');

    levelGridEl.querySelectorAll('.level-card:not(.locked)').forEach(card => {
      card.addEventListener('click', () => {
        window.ReactorAudio.playClick();
        startLevel(Number(card.dataset.levelIdx));
      });
    });
  }

  function syncSoundButtons() {
    const on = saveData.soundEnabled;
    window.ReactorAudio.setEnabled(on);
    btnMenuSound.textContent = on ? '🔊 SOUND: ON' : '🔇 SOUND: OFF';
    btnHudSound.textContent = on ? '🔊' : '🔇';
    btnSettingSound.textContent = on ? 'ON' : 'OFF';
  }

  function syncSettingsUI() {
    syncSoundButtons();
    btnSettingShake.textContent = saveData.shakeEnabled ? 'ON' : 'OFF';
  }

  function toggleSound() {
    saveData.soundEnabled = !saveData.soundEnabled;
    persistSave();
    syncSoundButtons();
    if (saveData.soundEnabled) {
      window.ReactorAudio.playClick();
      if (gameState === STATES.PLAYING) window.ReactorAudio.startHum();
    }
  }

  // ==================== INPUT LISTENERS ====================
  canvas.addEventListener('mousemove', e => {
    const rect = canvas.getBoundingClientRect();
    pointer.x = e.clientX - rect.left;
    pointer.y = e.clientY - rect.top;
    pointer.active = true;
  });

  canvas.addEventListener('mouseleave', () => {
    pointer.active = false;
  });

  canvas.addEventListener('click', e => {
    if (gameState !== STATES.PLAYING || cores.length <= 1) return;
    const rect = canvas.getBoundingClientRect();
    const cx = e.clientX - rect.left;
    const cy = e.clientY - rect.top;
    cores.forEach((c, idx) => {
      if (circleCircleCollide(cx, cy, 4, c.x, c.y, c.radius * 1.6)) {
        window.ReactorAudio.playClick();
        activeTargetIndex = idx % targets.length;
        renderTargetTabs();
        renderActivePattern();
      }
    });
  });

  window.addEventListener('keydown', e => {
    const key = e.key.toLowerCase();

    if (key === 'm') {
      toggleSound();
      return;
    }

    if (gameState === STATES.PLAYING) {
      if (key >= '1' && key <= '6') {
        handleChoiceSelection(Number(key) - 1);
      } else if (key === 'tab' || key === 'arrowright') {
        e.preventDefault();
        if (targets.length > 1) {
          activeTargetIndex = (activeTargetIndex + 1) % targets.length;
          renderTargetTabs();
          renderActivePattern();
        }
      } else if (key === 'arrowleft') {
        e.preventDefault();
        if (targets.length > 1) {
          activeTargetIndex = (activeTargetIndex - 1 + targets.length) % targets.length;
          renderTargetTabs();
          renderActivePattern();
        }
      } else if (key === 'p' || key === 'escape') {
        window.ReactorAudio.playClick();
        setState(STATES.PAUSED);
      } else if (key === 'r') {
        window.ReactorAudio.playClick();
        startLevel(currentLevelIndex);
      }
    } else if (gameState === STATES.PAUSED && (key === 'p' || key === 'escape')) {
      window.ReactorAudio.playClick();
      setState(STATES.PLAYING);
    }
  });

  // ==================== BUTTON WIRING ====================
  document.getElementById('btn-play').addEventListener('click', () => {
    window.ReactorAudio.playClick();
    startLevel(Math.min(7, saveData.unlockedLevel - 1));
  });
  document.getElementById('btn-level-select').addEventListener('click', () => {
    window.ReactorAudio.playClick();
    setState(STATES.LEVEL_SELECT);
  });
  document.getElementById('btn-how-to-play').addEventListener('click', () => {
    window.ReactorAudio.playClick();
    setState(STATES.INSTRUCTIONS);
  });
  document.getElementById('btn-settings').addEventListener('click', () => {
    window.ReactorAudio.playClick();
    setState(STATES.SETTINGS);
  });
  btnMenuSound.addEventListener('click', toggleSound);
  btnHudSound.addEventListener('click', toggleSound);

  document.getElementById('btn-levels-back').addEventListener('click', () => {
    window.ReactorAudio.playClick();
    setState(STATES.MENU);
  });
  document.getElementById('btn-instructions-back').addEventListener('click', () => {
    window.ReactorAudio.playClick();
    setState(STATES.MENU);
  });
  document.getElementById('btn-settings-back').addEventListener('click', () => {
    window.ReactorAudio.playClick();
    setState(STATES.MENU);
  });

  btnSettingSound.addEventListener('click', toggleSound);
  btnSettingShake.addEventListener('click', () => {
    saveData.shakeEnabled = !saveData.shakeEnabled;
    persistSave();
    syncSettingsUI();
    window.ReactorAudio.playClick();
  });
  document.getElementById('btn-reset-progress').addEventListener('click', () => {
    saveData = { bestScore: 0, unlockedLevel: 1, completedLevels: [], soundEnabled: saveData.soundEnabled, shakeEnabled: saveData.shakeEnabled };
    persistSave();
    window.ReactorAudio.playClick();
    setState(STATES.MENU);
  });

  // HUD & Pause buttons
  document.getElementById('btn-hud-pause').addEventListener('click', () => {
    window.ReactorAudio.playClick();
    setState(STATES.PAUSED);
  });
  document.getElementById('btn-hud-restart').addEventListener('click', () => {
    window.ReactorAudio.playClick();
    startLevel(currentLevelIndex);
  });
  document.getElementById('btn-resume').addEventListener('click', () => {
    window.ReactorAudio.playClick();
    setState(STATES.PLAYING);
  });
  document.getElementById('btn-pause-restart').addEventListener('click', () => {
    window.ReactorAudio.playClick();
    startLevel(currentLevelIndex);
  });
  document.getElementById('btn-pause-levels').addEventListener('click', () => {
    window.ReactorAudio.playClick();
    setState(STATES.LEVEL_SELECT);
  });
  document.getElementById('btn-pause-menu').addEventListener('click', () => {
    window.ReactorAudio.playClick();
    setState(STATES.MENU);
  });

  // Level Completed / Game Over / Game Completed buttons
  document.getElementById('btn-next-level').addEventListener('click', () => {
    window.ReactorAudio.playClick();
    startLevel(Math.min(7, currentLevelIndex + 1), true);
  });
  document.getElementById('btn-lc-replay').addEventListener('click', () => {
    window.ReactorAudio.playClick();
    startLevel(currentLevelIndex);
  });
  document.getElementById('btn-lc-menu').addEventListener('click', () => {
    window.ReactorAudio.playClick();
    setState(STATES.MENU);
  });

  document.getElementById('btn-retry').addEventListener('click', () => {
    window.ReactorAudio.playClick();
    startLevel(currentLevelIndex);
  });
  document.getElementById('btn-go-levels').addEventListener('click', () => {
    window.ReactorAudio.playClick();
    setState(STATES.LEVEL_SELECT);
  });
  document.getElementById('btn-go-menu').addEventListener('click', () => {
    window.ReactorAudio.playClick();
    setState(STATES.MENU);
  });

  document.getElementById('btn-gc-levels').addEventListener('click', () => {
    window.ReactorAudio.playClick();
    setState(STATES.LEVEL_SELECT);
  });
  document.getElementById('btn-gc-menu').addEventListener('click', () => {
    window.ReactorAudio.playClick();
    setState(STATES.MENU);
  });

  // ==================== BOOTSTRAP ====================
  resizeCanvas();
  setState(STATES.MENU);
  requestAnimationFrame(loop);
})();
