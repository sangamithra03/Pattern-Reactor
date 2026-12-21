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
  const gameWorkspaceEl = document.getElementById('game-workspace');
  const reactorStage = document.getElementById('reactor-stage');
  const canvas = document.getElementById('game-canvas');
  const ctx = canvas.getContext('2d');
  const screenFx = document.getElementById('screen-fx');
  const levelTransitionEl = document.getElementById('level-transition');
  const ltSectorEl = document.getElementById('lt-sector');
  const ltNameEl = document.getElementById('lt-name');
  const btnNextLevel = document.getElementById('btn-next-level');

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

  const hudBadgeLevel = document.getElementById('hud-badge-level');
  const hudBadgeScore = document.getElementById('hud-badge-score');
  const hudBadgeMistakes = document.getElementById('hud-badge-mistakes');
  const hudBadgeTimer = document.getElementById('hud-badge-timer');
  const hudLevel = document.getElementById('hud-level');
  const hudScore = document.getElementById('hud-score');
  const hudBest = document.getElementById('hud-best');
  const lcRecordPill = document.getElementById('lc-record-pill');
  const goRecordPill = document.getElementById('go-record-pill');
  const gcRecordPill = document.getElementById('gc-record-pill');
  const hudStreak = document.getElementById('hud-streak');
  const hudStabilityText = document.getElementById('hud-stability-text');
  const hudStabilityBar = document.getElementById('hud-stability-bar');
  const hudStabilityWarning = document.getElementById('hud-stability-warning');
  const stabilityPanelEl = document.querySelector('.stability-panel');
  const hudPatterns = document.getElementById('hud-patterns');
  const hudPatternsBar = document.getElementById('hud-patterns-bar');
  const hudMistakes = document.getElementById('hud-mistakes');
  const hudTimer = document.getElementById('hud-timer');
  const btnHudSound = document.getElementById('btn-hud-sound');

  const levelTitleBadge = document.getElementById('level-title-badge');
  const levelInstructionText = document.getElementById('level-instruction-text');
  const targetTabsEl = document.getElementById('target-tabs');
  const patternPanelEl = document.getElementById('pattern-panel');
  const patternHintEl = document.getElementById('pattern-hint');
  const patternSequenceEl = document.getElementById('pattern-sequence');
  const choicesPanelEl = document.getElementById('choices-panel');

  const menuBestScore = document.getElementById('menu-best-score');
  const menuSectorsCleared = document.getElementById('menu-sectors-cleared');
  const menuReactorCanvas = document.getElementById('menu-reactor-canvas');
  const menuReactorCtx = menuReactorCanvas ? menuReactorCanvas.getContext('2d') : null;
  const victoryReactorCanvas = document.getElementById('victory-reactor-canvas');
  const victoryReactorCtx = victoryReactorCanvas ? victoryReactorCanvas.getContext('2d') : null;
  const gameoverReactorCanvas = document.getElementById('gameover-reactor-canvas');
  const gameoverReactorCtx = gameoverReactorCanvas ? gameoverReactorCanvas.getContext('2d') : null;
  const btnGcPlayAgain = document.getElementById('btn-gc-play-again');
  const btnRetry = document.getElementById('btn-retry');
  const pauseLevelEl = document.getElementById('pause-level');
  const pauseScoreEl = document.getElementById('pause-score');
  const pauseStabilityEl = document.getElementById('pause-stability');
  const btnMenuSound = document.getElementById('btn-menu-sound');
  const btnSettingSound = document.getElementById('btn-setting-sound');
  const btnSettingMusic = document.getElementById('btn-setting-music');
  const btnSettingSfx = document.getElementById('btn-setting-sfx');
  const rangeSettingVolume = document.getElementById('range-setting-volume');
  const settingVolumeValue = document.getElementById('setting-volume-value');
  const rangeSettingMusicVolume = document.getElementById('range-setting-music-volume');
  const settingMusicVolumeValue = document.getElementById('setting-music-volume-value');
  const rangeSettingSfxVolume = document.getElementById('range-setting-sfx-volume');
  const settingSfxVolumeValue = document.getElementById('setting-sfx-volume-value');
  const btnSettingBg = document.getElementById('btn-setting-bg');
  const btnSettingShake = document.getElementById('btn-setting-shake');
  const btnSettingResetDefaults = document.getElementById('btn-setting-reset-defaults');
  const settingsConfirmBar = document.getElementById('settings-confirm-bar');
  const settingsConfirmText = document.getElementById('settings-confirm-text');
  const btnSettingsConfirmYes = document.getElementById('btn-settings-confirm-yes');
  const btnSettingsConfirmNo = document.getElementById('btn-settings-confirm-no');
  const levelGridEl = document.getElementById('level-grid');

  // ==================== SAVE DATA ====================
  function clampUnit(val, fallback) {
    return typeof val === 'number' && !Number.isNaN(val) ? Math.max(0, Math.min(1, val)) : fallback;
  }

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
          musicEnabled: parsed.musicEnabled !== false,
          sfxEnabled: parsed.sfxEnabled !== false,
          volume: clampUnit(parsed.volume, 0.7),
          musicVolume: clampUnit(parsed.musicVolume, 0.65),
          sfxVolume: clampUnit(parsed.sfxVolume, 0.85),
          bgAnimationEnabled: parsed.bgAnimationEnabled !== false,
          shakeEnabled: parsed.shakeEnabled !== false
        };
      }
    } catch (_) { }
    return {
      bestScore: 0,
      unlockedLevel: 1,
      completedLevels: [],
      soundEnabled: true,
      musicEnabled: true,
      sfxEnabled: true,
      volume: 0.7,
      musicVolume: 0.65,
      sfxVolume: 0.85,
      bgAnimationEnabled: true,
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
  let displayedScore = 0;
  let lastScoreTarget = 0;
  let isNewRecord = false;
  let levelScore = 0;
  let streak = 0;
  let stability = 100;
  let timeRemaining = 90;
  let mistakesLeft = 5;
  let mistakesMade = 0;
  let patternsCompleted = 0;

  let targets = [];
  let activeTargetIndex = 0;
  let focusedChoiceIndex = 0;
  let isResolvingTile = false;
  let tileTransitionTimer = null;
  let isLevelTransitioning = false;
  let levelTransitionTimer = null;

  // Canvas & Entities
  let width = 800;
  let height = 300;
  let dpr = Math.min(window.devicePixelRatio || 1, 2);

  let cores = [];
  let obstacles = [];
  let hazards = [];
  let particles = [];
  let shockwaves = [];

  const pointer = { x: -999, y: -999, active: false, hitCooldown: 0 };
  const reducedMotionQuery = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  let prefersReducedMotion = reducedMotionQuery ? reducedMotionQuery.matches : false;
  if (reducedMotionQuery && typeof reducedMotionQuery.addEventListener === 'function') {
    reducedMotionQuery.addEventListener('change', e => {
      prefersReducedMotion = e.matches;
    });
  }
  let transitionPulse = 0;
  let lastFrameTime = performance.now();

  // ==================== CANVAS RESIZE ====================
  function resizeCanvas() {
    const rect = reactorStage.getBoundingClientRect();
    const nextW = Math.max(260, Math.floor(rect.width || window.innerWidth));
    const nextH = Math.max(160, Math.floor(rect.height || 240));
    if (nextW === width && nextH === height && canvas.width > 0) return;

    width = nextW;
    height = nextH;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    if (gameState === STATES.PLAYING || gameState === STATES.PAUSED) {
      layoutCores();
      clampEntitiesToArena();
    } else {
      layoutMenuCore();
    }
  }

  window.addEventListener('resize', resizeCanvas);
  if (typeof ResizeObserver === 'function') {
    const ro = new ResizeObserver(() => resizeCanvas());
    ro.observe(reactorStage);
  }

  function layoutMenuCore() {
    const baseR = Math.max(30, Math.min(width, height) * 0.22);
    cores = [{
      x: width / 2,
      y: height / 2,
      radius: baseR,
      angle: 0,
      pulse: 0,
      label: 'CORE'
    }];
  }

  function layoutCores() {
    const cfg = window.REACTOR_LEVELS[currentLevelIndex];
    const cy = height * 0.5;
    const count = cfg.coreCount || 1;
    const scaleRef = Math.min(width * 0.45, height);
    const baseR = Math.max(
      24,
      scaleRef * (count === 1 ? 0.22 : count === 2 ? 0.175 : 0.15)
    );

    cores = [];
    if (count === 1) {
      cores.push({ x: width / 2, y: cy, radius: baseR, angle: 0, pulse: 0, label: 'CORE A' });
    } else if (count === 2) {
      const offset = Math.min(width * 0.23, 190);
      cores.push({ x: width / 2 - offset, y: cy, radius: baseR, angle: 0, pulse: 0, label: 'CORE A' });
      cores.push({ x: width / 2 + offset, y: cy, radius: baseR, angle: 1.2, pulse: 0, label: 'CORE B' });
    } else {
      const offset = Math.min(width * 0.26, 230);
      const yOffset = Math.min(height * 0.12, 22);
      cores.push({ x: width / 2 - offset, y: cy + yOffset, radius: baseR, angle: 0, pulse: 0, label: 'CORE A' });
      cores.push({ x: width / 2, y: cy - yOffset, radius: baseR, angle: 1.0, pulse: 0, label: 'CORE B' });
      cores.push({ x: width / 2 + offset, y: cy + yOffset, radius: baseR, angle: 2.1, pulse: 0, label: 'CORE C' });
    }

    // Keep orbital rotor hazards anchored to updated core positions
    let rotorIdx = 0;
    hazards.forEach(h => {
      if (h.kind === 'rotor') {
        const core = cores[rotorIdx % cores.length];
        h.cx = core.x;
        h.cy = core.y;
        h.orbitRadius = Math.min(Math.min(width, height) * 0.42, core.radius + 36 + rotorIdx * 16);
        rotorIdx++;
      }
    });
  }

  function clampEntitiesToArena() {
    const pad = 16;
    obstacles.forEach(o => {
      o.x = Math.max(pad, Math.min(width - o.w - pad, o.x));
      o.y = Math.max(pad, Math.min(height - o.h - pad, o.y));
    });
    hazards.forEach(h => {
      if (h.kind === 'orb') {
        h.x = Math.max(pad + h.radius, Math.min(width - pad - h.radius, h.x));
        h.y = Math.max(pad + h.radius, Math.min(height - pad - h.radius, h.y));
      }
    });
  }

  // ==================== STATE TRANSITIONS ====================
  function resetViewportScroll(activeScreenEl) {
    try {
      window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
    } catch (_) {
      window.scrollTo(0, 0);
    }
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
    if (activeScreenEl) {
      activeScreenEl.scrollTop = 0;
    }
  }

  function setState(newState) {
    const prevState = gameState;
    gameState = newState;

    Object.values(screens).forEach(el => el.classList.add('hidden'));
    hudEl.classList.add('hidden');
    gameplayUiEl.classList.add('hidden');
    gameplayUiEl.classList.remove('is-paused');
    if (gameWorkspaceEl) gameWorkspaceEl.classList.add('hidden');

    if (newState === STATES.PLAYING) {
      if (gameWorkspaceEl) gameWorkspaceEl.classList.remove('hidden');
      hudEl.classList.remove('hidden');
      gameplayUiEl.classList.remove('hidden');
      lastFrameTime = performance.now();
      window.ReactorAudio.startMusic();
      window.ReactorAudio.setMusicPaused(false);
    } else if (newState === STATES.PAUSED) {
      const cfg = window.REACTOR_LEVELS[currentLevelIndex];
      if (pauseLevelEl && cfg) pauseLevelEl.textContent = `${cfg.id} / ${window.REACTOR_LEVELS.length}`;
      if (pauseScoreEl) pauseScoreEl.textContent = totalScore.toLocaleString();
      if (pauseStabilityEl) pauseStabilityEl.textContent = `${Math.max(0, Math.round(stability))}%`;

      if (gameWorkspaceEl) gameWorkspaceEl.classList.remove('hidden');
      hudEl.classList.remove('hidden');
      gameplayUiEl.classList.remove('hidden');
      gameplayUiEl.classList.add('is-paused');
      screens.PAUSED.classList.remove('hidden');
      window.ReactorAudio.setMusicPaused(true);
    } else {
      if (newState === STATES.LEVEL_COMPLETED) {
        window.ReactorAudio.setMusicPaused(false);
      } else {
        window.ReactorAudio.stopMusic();
      }
      if (screens[newState]) {
        screens[newState].classList.remove('hidden');
      }
    }

    if (newState !== STATES.PAUSED && !(prevState === STATES.PAUSED && newState === STATES.PLAYING)) {
      resetViewportScroll(screens[newState]);
      requestAnimationFrame(() => {
        resetViewportScroll(screens[newState]);
        resizeCanvas();
      });
    } else {
      requestAnimationFrame(resizeCanvas);
    }

    resizeCanvas();

    if (newState === STATES.MENU) {
      layoutMenuCore();
      syncSoundButtons();
      menuBestScore.textContent = saveData.bestScore.toLocaleString();
      if (menuSectorsCleared) {
        menuSectorsCleared.textContent = `${saveData.completedLevels.length} / 8`;
      }
      const playBtn = document.getElementById('btn-play');
      if (playBtn) playBtn.focus({ preventScroll: true });
    } else if (newState === STATES.PAUSED) {
      const resumeBtn = document.getElementById('btn-resume');
      if (resumeBtn) resumeBtn.focus({ preventScroll: true });
    } else if (newState === STATES.LEVEL_COMPLETED) {
      if (btnNextLevel) btnNextLevel.focus({ preventScroll: true });
    } else if (newState === STATES.GAME_OVER) {
      if (btnRetry) btnRetry.focus({ preventScroll: true });
    } else if (newState === STATES.GAME_COMPLETED) {
      if (btnGcPlayAgain) btnGcPlayAgain.focus({ preventScroll: true });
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
      displayedScore = 0;
      lastScoreTarget = 0;
      isNewRecord = false;
    }
    levelScore = 0;
    streak = 0;
    stability = 100;
    timeRemaining = cfg.timeLimit;
    mistakesLeft = cfg.maxMistakes;
    mistakesMade = 0;
    patternsCompleted = 0;
    transitionPulse = 1.0;

    particles = [];
    shockwaves = [];
    pointer.hitCooldown = 0;
    isResolvingTile = false;
    isLevelTransitioning = false;
    if (tileTransitionTimer) {
      clearTimeout(tileTransitionTimer);
      tileTransitionTimer = null;
    }
    if (levelTransitionTimer) {
      clearTimeout(levelTransitionTimer);
      levelTransitionTimer = null;
    }
    if (levelTransitionEl) levelTransitionEl.classList.add('hidden');
    if (btnNextLevel) btnNextLevel.disabled = false;

    if (gameWorkspaceEl) {
      gameWorkspaceEl.classList.remove('workspace-enter');
      void gameWorkspaceEl.offsetWidth;
      gameWorkspaceEl.classList.add('workspace-enter');
    }

    levelTitleBadge.textContent = `LEVEL ${cfg.id} — ${cfg.name.toUpperCase()}`;
    levelInstructionText.textContent = cfg.instruction;

    setState(STATES.PLAYING);
    resizeCanvas();
    layoutCores();
    spawnObstaclesAndHazards(cfg);
    initTargets(cfg);

    updateHUD();
    renderTargetTabs();
    renderActivePattern();
    cores.forEach((_, idx) => triggerCoreReaction(idx, 'activate'));

    if (hudBadgeLevel) {
      hudBadgeLevel.classList.remove('hud-level-flash');
      void hudBadgeLevel.offsetWidth;
      hudBadgeLevel.classList.add('hud-level-flash');
      setTimeout(() => hudBadgeLevel.classList.remove('hud-level-flash'), 650);
    }
  }

  function triggerCoreReaction(coreIdx, type) {
    const core = cores[coreIdx];
    if (!core) return;
    core.reactionType = type;
    core.reactionTimer = type === 'pattern' ? 0.35 : type === 'complete' ? 1.2 : 0.65;

    if (type === 'activate') {
      core.pulse = 0.85;
      shockwaves.push({
        x: core.x,
        y: core.y,
        r: core.radius * 0.6,
        maxR: core.radius * 2.6,
        color: '#00f0ff',
        alpha: 0.85
      });
      spawnParticles(core.x, core.y, '#00f0ff', prefersReducedMotion ? 8 : 20);
    } else if (type === 'pattern') {
      core.pulse = Math.max(core.pulse, 0.35);
    } else if (type === 'correct') {
      core.pulse = 1.0;
      shockwaves.push({
        x: core.x,
        y: core.y,
        r: core.radius,
        maxR: core.radius * 2.5,
        color: '#22c55e',
        alpha: 0.92
      });
      spawnParticles(core.x, core.y, '#22c55e', prefersReducedMotion ? 8 : 26);
    } else if (type === 'wrong') {
      core.pulse = 0.7;
      shockwaves.push({
        x: core.x,
        y: core.y,
        r: core.radius * 0.8,
        maxR: core.radius * 2.1,
        color: '#ef4444',
        alpha: 0.85
      });
      spawnParticles(core.x, core.y, '#ef4444', prefersReducedMotion ? 8 : 22);
    } else if (type === 'complete') {
      core.pulse = 1.15;
      shockwaves.push({
        x: core.x,
        y: core.y,
        r: core.radius,
        maxR: core.radius * 3.4,
        color: '#22c55e',
        alpha: 1.0
      });
      spawnParticles(core.x, core.y, '#00f0ff', prefersReducedMotion ? 10 : 32);
    }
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
    const pad = 16;
    const obsW = Math.max(36, Math.min(54, width * 0.08));
    const obsH = Math.max(26, Math.min(40, height * 0.14));

    // Static obstacles (armored containment pylons)
    for (let i = 0; i < cfg.staticObstacles; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const ox = width / 2 + side * (width * 0.28 + (i * 14));
      const oy = height * (0.25 + (i % 3) * 0.25);
      obstacles.push({
        x: Math.max(pad, Math.min(width - obsW - pad, ox - obsW / 2)),
        y: Math.max(pad, Math.min(height - obsH - pad, oy - obsH / 2)),
        w: obsW,
        h: obsH
      });
    }

    // Moving plasma hazards
    const speedScale = Math.min(1, Math.max(0.65, width / 760));
    for (let i = 0; i < cfg.movingHazards; i++) {
      const angle = (Math.PI * 2 * i) / Math.max(1, cfg.movingHazards) + 0.45;
      const speed = cfg.hazardSpeed * speedScale;
      hazards.push({
        kind: 'orb',
        x: width * (0.18 + 0.64 * ((i + 0.5) / Math.max(1, cfg.movingHazards))),
        y: pad + 24 + (i % 2) * Math.max(40, height - pad * 2 - 64),
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        radius: Math.max(10, Math.min(14, Math.min(width, height) * 0.045)),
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
        orbitRadius: Math.min(Math.min(width, height) * 0.42, core.radius + 36 + i * 16),
        orbitAngle: i * Math.PI,
        orbitSpeed: (i % 2 === 0 ? 1 : -1) * (1.45 + cfg.id * 0.12),
        x: core.x,
        y: core.y,
        radius: Math.max(10, Math.min(13, Math.min(width, height) * 0.042)),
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
        if (gameState !== STATES.PLAYING || isResolvingTile || isLevelTransitioning) return;
        window.ReactorAudio.playClick();
        activeTargetIndex = Number(btn.dataset.targetIdx);
        renderTargetTabs();
        renderActivePattern();
      });
    });
  }

  function setFocusedChoice(idx, moveDomFocus = false) {
    const btns = Array.from(choicesPanelEl.querySelectorAll('.choice-btn'));
    if (btns.length === 0) return;

    const enabledIndices = btns
      .map((b, i) => (b.disabled ? -1 : i))
      .filter(i => i !== -1);
    if (enabledIndices.length === 0) return;

    let targetIdx = idx;
    if (!enabledIndices.includes(targetIdx)) {
      targetIdx = enabledIndices[0];
    }
    focusedChoiceIndex = targetIdx;

    btns.forEach((b, i) => {
      b.classList.toggle('is-kb-focused', i === targetIdx);
    });

    if (moveDomFocus && btns[targetIdx]) {
      btns[targetIdx].focus({ preventScroll: true });
    }
  }

  function moveChoiceFocus(delta) {
    const btns = Array.from(choicesPanelEl.querySelectorAll('.choice-btn'));
    const enabledIndices = btns
      .map((b, i) => (b.disabled ? -1 : i))
      .filter(i => i !== -1);
    if (enabledIndices.length === 0) return;

    const curPos = enabledIndices.indexOf(focusedChoiceIndex);
    const nextPos = curPos === -1
      ? 0
      : (curPos + delta + enabledIndices.length) % enabledIndices.length;
    setFocusedChoice(enabledIndices[nextPos], true);
  }

  function renderActivePattern() {
    const target = targets[activeTargetIndex];
    if (!target) return;

    isResolvingTile = false;
    focusedChoiceIndex = 0;
    patternSequenceEl.classList.remove('sequence-complete');

    const puzzle = target.puzzle;
    patternHintEl.textContent = `${target.label}: ${puzzle.hint}`;

    patternSequenceEl.innerHTML = puzzle.sequence
      .map((tok, idx) => {
        if (idx === puzzle.missingIndex) {
          return `<div class="pattern-slot missing" style="--tile-idx:${idx}">?</div>`;
        }
        return `<div class="pattern-slot" style="--tile-idx:${idx}">${window.PatternEngine.renderTokenHTML(tok)}</div>`;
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
        const idx = Number(btn.dataset.choiceIdx);
        focusedChoiceIndex = idx;
        handleChoiceSelection(idx);
      });
    });

    if (cores.length > 0) {
      triggerCoreReaction(activeTargetIndex % cores.length, 'pattern');
    }
  }

  function flashBoard(cls) {
    if (!patternPanelEl) return;
    patternPanelEl.classList.remove('board-correct', 'board-wrong');
    void patternPanelEl.offsetWidth;
    patternPanelEl.classList.add(cls);
    setTimeout(() => {
      patternPanelEl.classList.remove(cls);
    }, 280);
  }

  // ==================== ANSWER HANDLING & SCORING ====================
  let lastChoiceTapTime = 0;

  function handleChoiceSelection(choiceIdx) {
    if (gameState !== STATES.PLAYING || isResolvingTile || isLevelTransitioning) return;
    const nowMs = performance.now();
    if (nowMs - lastChoiceTapTime < 120) return;
    lastChoiceTapTime = nowMs;

    const target = targets[activeTargetIndex];
    if (!target || target.solved) return;

    const chosen = target.puzzle.choices[choiceIdx];
    if (!chosen) return;

    const choiceButtons = Array.from(choicesPanelEl.querySelectorAll('.choice-btn'));
    const clickedBtn = choiceButtons[choiceIdx];
    if (clickedBtn && clickedBtn.disabled) return;

    const cfg = window.REACTOR_LEVELS[currentLevelIndex];
    const chosenKey = window.PatternEngine.tokenKey(chosen);
    window.ReactorAudio.playTileSelect();

    if (chosenKey === target.puzzle.answerKey) {
      isResolvingTile = true;
      window.ReactorAudio.playCorrect();
      triggerFlash('fx-success');
      flashBoard('board-correct');
      if (window.ReactorBackground) window.ReactorBackground.trigger('select');

      // Highlight selected & completed tiles
      choiceButtons.forEach((btn, idx) => {
        btn.disabled = true;
        if (idx === choiceIdx) {
          btn.classList.add('is-selected', 'tile-correct');
        } else {
          btn.classList.add('tile-disabled');
        }
      });

      const missingSlot = patternSequenceEl.querySelector('.pattern-slot.missing');
      if (missingSlot) {
        missingSlot.innerHTML = window.PatternEngine.renderTokenHTML(chosen);
        missingSlot.classList.add('tile-correct');
      }
      patternSequenceEl.classList.add('sequence-complete');

      streak++;
      const streakBonus = (streak - 1) * 20;
      const earned = 100 + streakBonus;
      levelScore += earned;
      totalScore += earned;
      checkAndSaveHighScore();

      stability = Math.min(100, stability + 12);
      patternsCompleted++;

      const coreIdx = cores.length > 0 ? activeTargetIndex % cores.length : 0;
      triggerCoreReaction(coreIdx, 'correct');
      updateHUD();

      const delayMs = prefersReducedMotion ? 50 : 200;
      tileTransitionTimer = setTimeout(() => {
        tileTransitionTimer = null;
        if (gameState !== STATES.PLAYING || isLevelTransitioning) return;

        if (patternsCompleted >= cfg.patternsRequired) {
          completeLevel();
          return;
        }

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
      }, delayMs);
      return;
    } else {
      window.ReactorAudio.playIncorrect();
      triggerFlash('fx-error');
      flashBoard('board-wrong');
      triggerShake();
      if (window.ReactorBackground) window.ReactorBackground.trigger('error');

      if (clickedBtn) {
        clickedBtn.disabled = true;
        clickedBtn.classList.add('tile-wrong', 'tile-disabled');
        setFocusedChoice(focusedChoiceIndex, false);
      }
      const missingSlot = patternSequenceEl.querySelector('.pattern-slot.missing');
      if (missingSlot) {
        missingSlot.classList.remove('tile-wrong');
        void missingSlot.offsetWidth;
        missingSlot.classList.add('tile-wrong');
      }

      streak = 0;
      levelScore = Math.max(0, levelScore - 25);
      totalScore = Math.max(0, totalScore - 25);
      stability = Math.max(0, stability - 18);
      mistakesMade++;
      mistakesLeft = Math.max(0, mistakesLeft - 1);

      const coreIdx = cores.length > 0 ? activeTargetIndex % cores.length : 0;
      triggerCoreReaction(coreIdx, 'wrong');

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
    if (gameState !== STATES.PLAYING || isLevelTransitioning) return;
    isLevelTransitioning = true;

    window.ReactorAudio.playLevelComplete();
    cores.forEach((_, idx) => triggerCoreReaction(idx, 'complete'));
    if (window.ReactorBackground) window.ReactorBackground.trigger('complete');
    const cfg = window.REACTOR_LEVELS[currentLevelIndex];

    const timeBonus = Math.round(timeRemaining * 5);
    const perfectBonus = mistakesMade === 0 ? 250 : 0;
    const bonusTotal = timeBonus + perfectBonus;

    levelScore += bonusTotal;
    totalScore += bonusTotal;
    checkAndSaveHighScore();
    if (!saveData.completedLevels.includes(cfg.id)) {
      saveData.completedLevels.push(cfg.id);
    }
    if (cfg.id < 8 && saveData.unlockedLevel < cfg.id + 1) {
      saveData.unlockedLevel = cfg.id + 1;
    }
    persistSave();

    const isFinalLevel = currentLevelIndex === window.REACTOR_LEVELS.length - 1;
    const burstDelay = prefersReducedMotion ? 60 : 320;
    levelTransitionTimer = setTimeout(() => {
      levelTransitionTimer = null;
      isLevelTransitioning = false;

      if (isFinalLevel) {
        window.ReactorAudio.playVictory();
        document.getElementById('gc-score').textContent = totalScore.toLocaleString();
        document.getElementById('gc-best').textContent = saveData.bestScore.toLocaleString();
        if (gcRecordPill) gcRecordPill.classList.toggle('hidden', !isNewRecord);
        const gcLevelsEl = document.getElementById('gc-levels-completed');
        if (gcLevelsEl) {
          gcLevelsEl.textContent = `${saveData.completedLevels.length} / ${window.REACTOR_LEVELS.length}`;
        }
        victoryBurst = 1.0;
        if (btnGcPlayAgain) btnGcPlayAgain.disabled = false;
        setState(STATES.GAME_COMPLETED);
      } else {
        document.getElementById('lc-title').textContent = `LEVEL ${cfg.id} COMPLETE`;
        document.getElementById('lc-score').textContent = levelScore.toLocaleString();
        document.getElementById('lc-time-bonus').textContent = `+${timeBonus}`;
        document.getElementById('lc-perfect-bonus').textContent = `+${perfectBonus}`;
        document.getElementById('lc-stability').textContent = `${Math.round(stability)}%`;
        if (lcRecordPill) lcRecordPill.classList.toggle('hidden', !isNewRecord);
        if (btnNextLevel) btnNextLevel.disabled = false;
        setState(STATES.LEVEL_COMPLETED);
      }
    }, burstDelay);
  }

  function triggerGameOver(reason) {
    isResolvingTile = false;
    isLevelTransitioning = false;
    if (tileTransitionTimer) {
      clearTimeout(tileTransitionTimer);
      tileTransitionTimer = null;
    }
    if (levelTransitionTimer) {
      clearTimeout(levelTransitionTimer);
      levelTransitionTimer = null;
    }
    if (levelTransitionEl) levelTransitionEl.classList.add('hidden');
    if (btnNextLevel) btnNextLevel.disabled = false;

    if (gameWorkspaceEl) {
      gameWorkspaceEl.classList.remove('workspace-enter');
      void gameWorkspaceEl.offsetWidth;
      gameWorkspaceEl.classList.add('workspace-enter');
    }
    window.ReactorAudio.playMeltdown();
    triggerFlash('fx-meltdown');
    triggerShake();

    cores.forEach(c => {
      spawnParticles(c.x, c.y, '#f97316', 45);
      shockwaves.push({
        x: c.x,
        y: c.y,
        r: c.radius,
        maxR: c.radius * 4,
        color: '#ef4444',
        alpha: 1
      });
    });

    checkAndSaveHighScore();

    const cfg = window.REACTOR_LEVELS[currentLevelIndex];
    shutdownProgress = 0;
    shutdownParticles = Array.from({ length: 14 }, (_, i) => ({
      angle: (Math.PI * 2 * i) / 14,
      dist: 24 + Math.random() * 16,
      speed: 18 + Math.random() * 24,
      alpha: 0.75 + Math.random() * 0.25,
      size: 1.8 + Math.random() * 2,
      color: i % 2 === 0 ? '#ef4444' : '#f97316'
    }));

    document.getElementById('go-reason').textContent = reason;
    document.getElementById('go-score').textContent = totalScore.toLocaleString();
    const goLevelEl = document.getElementById('go-level');
    if (goLevelEl && cfg) {
      goLevelEl.textContent = `SECTOR 0${cfg.id}`;
    }
    document.getElementById('go-best').textContent = saveData.bestScore.toLocaleString();
    if (goRecordPill) goRecordPill.classList.toggle('hidden', !isNewRecord);
    if (btnRetry) btnRetry.disabled = false;
    setState(STATES.GAME_OVER);
  }

  function checkAndSaveHighScore() {
    if (totalScore > saveData.bestScore) {
      saveData.bestScore = totalScore;
      isNewRecord = true;
      persistSave();
    }
  }

  // ==================== HUD & VISUAL FX HELPERS ====================
  const hudCache = {
    level: '',
    score: '',
    best: '',
    newRecord: null,
    streak: '',
    patterns: '',
    progressPct: -1,
    mistakes: '',
    timer: '',
    stabilityPct: -1,
    stabilityBand: ''
  };

  function updateHUD() {
    const cfg = window.REACTOR_LEVELS[currentLevelIndex];
    const levelStr = `${cfg.id} / 8`;
    if (hudCache.level !== levelStr) {
      hudCache.level = levelStr;
      hudLevel.textContent = levelStr;
    }

    if (totalScore !== lastScoreTarget) {
      lastScoreTarget = totalScore;
      hudScore.classList.remove('hud-value-bump');
      void hudScore.offsetWidth;
      hudScore.classList.add('hud-value-bump');
      setTimeout(() => hudScore.classList.remove('hud-value-bump'), 180);
    }
    const scoreStr = Math.round(displayedScore).toLocaleString();
    if (hudCache.score !== scoreStr) {
      hudCache.score = scoreStr;
      hudScore.textContent = scoreStr;
    }

    const bestStr = `BEST ${saveData.bestScore.toLocaleString()}`;
    if (hudBest && hudCache.best !== bestStr) {
      hudCache.best = bestStr;
      hudBest.textContent = bestStr;
    }
    if (hudBadgeScore && hudCache.newRecord !== isNewRecord) {
      hudCache.newRecord = isNewRecord;
      hudBadgeScore.classList.toggle('is-new-record', isNewRecord);
    }

    const streakStr = `${streak}x`;
    if (hudCache.streak !== streakStr) {
      hudCache.streak = streakStr;
      hudStreak.textContent = streakStr;
    }

    const patternsStr = `${patternsCompleted} / ${cfg.patternsRequired}`;
    if (hudCache.patterns !== patternsStr) {
      hudCache.patterns = patternsStr;
      hudPatterns.textContent = patternsStr;
    }

    const progressPct = Math.min(100, Math.round((patternsCompleted / Math.max(1, cfg.patternsRequired)) * 100));
    if (hudPatternsBar && hudCache.progressPct !== progressPct) {
      hudCache.progressPct = progressPct;
      hudPatternsBar.style.width = `${progressPct}%`;
    }

    const mistakesStr = `${mistakesLeft}`;
    if (hudCache.mistakes !== mistakesStr) {
      hudCache.mistakes = mistakesStr;
      hudMistakes.textContent = mistakesStr;
      if (hudBadgeMistakes) {
        hudBadgeMistakes.classList.toggle('is-alert', mistakesLeft <= 1);
      }
    }

    const mins = Math.floor(Math.max(0, timeRemaining) / 60);
    const secs = Math.floor(Math.max(0, timeRemaining) % 60);
    const timerStr = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
    if (hudCache.timer !== timerStr) {
      hudCache.timer = timerStr;
      hudTimer.textContent = timerStr;
      const isLowTime = timeRemaining <= 12;
      hudTimer.style.color = isLowTime ? '#f87171' : '#e2e8f0';
      if (hudBadgeTimer) {
        hudBadgeTimer.classList.toggle('is-alert', isLowTime);
      }
    }

    const pct = Math.max(0, Math.min(100, Math.round(stability)));
    if (hudCache.stabilityPct !== pct) {
      hudCache.stabilityPct = pct;
      hudStabilityText.textContent = `${pct}%`;
      hudStabilityBar.style.width = `${pct}%`;
    }

    const band = pct <= 30 ? 'critical' : pct <= 60 ? 'warn' : 'normal';
    if (hudCache.stabilityBand !== band) {
      hudCache.stabilityBand = band;
      hudStabilityBar.classList.remove('warn', 'critical');
      if (band === 'critical') {
        hudStabilityBar.classList.add('critical');
        if (hudStabilityWarning) hudStabilityWarning.classList.remove('hidden');
        if (stabilityPanelEl) stabilityPanelEl.classList.add('is-low');
        hudEl.classList.add('hud-critical');
      } else if (band === 'warn') {
        hudStabilityBar.classList.add('warn');
        if (hudStabilityWarning) hudStabilityWarning.classList.add('hidden');
        if (stabilityPanelEl) stabilityPanelEl.classList.remove('is-low');
        hudEl.classList.remove('hud-critical');
      } else {
        if (hudStabilityWarning) hudStabilityWarning.classList.add('hidden');
        if (stabilityPanelEl) stabilityPanelEl.classList.remove('is-low');
        hudEl.classList.remove('hud-critical');
      }
    }
  }

  function triggerFlash(cls) {
    screenFx.className = `screen-fx ${cls}`;
    setTimeout(() => {
      screenFx.className = 'screen-fx';
    }, 240);
  }

  function triggerShake() {
    if (!saveData.shakeEnabled || prefersReducedMotion) return;
    appShell.classList.remove('shake');
    void appShell.offsetWidth;
    appShell.classList.add('shake');
  }

  function spawnParticles(x, y, color, count) {
    const isMobile = window.innerWidth <= 768;
    const maxParticles = isMobile ? 60 : 120;
    const actualCount = isMobile ? Math.max(4, Math.ceil(count * 0.6)) : count;
    for (let i = 0; i < actualCount; i++) {
      if (particles.length >= maxParticles) break;
      const a = Math.random() * Math.PI * 2;
      const spd = 40 + Math.random() * 170;
      particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        life: 0.45 + Math.random() * 0.45,
        maxLife: 0.9,
        size: 2 + Math.random() * 3.2,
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
    if (gameState === STATES.PAUSED) return;
    if (transitionPulse > 0) transitionPulse = Math.max(0, transitionPulse - dt * 1.5);

    if (displayedScore !== totalScore) {
      if (prefersReducedMotion || Math.abs(totalScore - displayedScore) < 1) {
        displayedScore = totalScore;
      } else {
        displayedScore += (totalScore - displayedScore) * Math.min(1, dt * 14);
      }
    }

    const isMobile = window.innerWidth <= 768;
    const particleChance = prefersReducedMotion ? 0.08 : isMobile ? 0.18 : 0.36;
    if (Math.random() < particleChance && cores.length > 0) {
      const c = cores[Math.floor(Math.random() * cores.length)];
      const a = Math.random() * Math.PI * 2;
      const r = c.radius + 8 + Math.random() * 24;
      particles.push({
        x: c.x + Math.cos(a) * r,
        y: c.y + Math.sin(a) * r,
        vx: Math.cos(a) * 20,
        vy: Math.sin(a) * 20 - 10,
        life: 0.85,
        maxLife: 0.85,
        size: 2,
        color: stability < 30 ? '#ef4444' : stability < 60 ? '#f97316' : '#00f0ff'
      });
    }

    const motionScale = prefersReducedMotion ? 0.25 : 1;
    cores.forEach((c, idx) => {
      const speedMult = stability < 30 ? 1.85 : stability < 60 ? 1.35 : 1;
      c.angle += dt * (0.85 + idx * 0.22) * speedMult * motionScale;
      if (c.pulse > 0) c.pulse = Math.max(0, c.pulse - dt * 2.1);
      if (c.reactionTimer > 0) {
        c.reactionTimer = Math.max(0, c.reactionTimer - dt);
        if (c.reactionTimer === 0) c.reactionType = 'none';
      }
    });

    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
      if (p.life <= 0) particles.splice(i, 1);
    }

    for (let i = shockwaves.length - 1; i >= 0; i--) {
      const s = shockwaves[i];
      s.r += (s.maxR - s.r) * dt * 4.5;
      s.alpha -= dt * 1.6;
      if (s.alpha <= 0) shockwaves.splice(i, 1);
    }

    if (gameState !== STATES.PLAYING || isLevelTransitioning) return;

    const cfg = window.REACTOR_LEVELS[currentLevelIndex];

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

    const pad = 16;
    if (pointer.hitCooldown > 0) pointer.hitCooldown = Math.max(0, pointer.hitCooldown - dt);

    hazards.forEach(h => {
      h.rot += dt * 3.5;
      if (h.kind === 'orb') {
        h.x += h.vx * dt;
        h.y += h.vy * dt;

        if (h.x - h.radius < pad) { h.x = pad + h.radius; h.vx *= -1; }
        if (h.x + h.radius > width - pad) { h.x = width - pad - h.radius; h.vx *= -1; }
        if (h.y - h.radius < pad) { h.y = pad + h.radius; h.vy *= -1; }
        if (h.y + h.radius > height - pad) { h.y = height - pad - h.radius; h.vy *= -1; }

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

      if (pointer.active && pointer.hitCooldown <= 0) {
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

    // Arena grid
    ctx.save();
    ctx.strokeStyle = 'rgba(0, 240, 255, 0.055)';
    ctx.lineWidth = 1;
    const grid = 40;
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

    // Energy conduits between multiple cores
    if (cores.length > 1) {
      ctx.save();
      ctx.strokeStyle = 'rgba(59, 130, 246, 0.42)';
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

    // Reactor Cores (Multi-layered 2D game object)
    const nowSec = performance.now() * 0.001;
    cores.forEach((c, idx) => {
      const isSelected = gameState === STATES.PLAYING && idx === activeTargetIndex % cores.length;

      // Determine state-reactive core palette
      let coreColor = '#00f0ff';
      let secondaryColor = '#3b82f6';
      let harmonicColor = '#a855f7';

      if (gameState === STATES.GAME_OVER) {
        coreColor = '#ef4444';
        secondaryColor = '#f97316';
        harmonicColor = '#ef4444';
      } else if (c.reactionTimer > 0 && (c.reactionType === 'correct' || c.reactionType === 'complete')) {
        coreColor = '#22c55e';
        secondaryColor = '#00f0ff';
        harmonicColor = '#4ade80';
      } else if (c.reactionTimer > 0 && c.reactionType === 'wrong') {
        coreColor = '#ef4444';
        secondaryColor = '#f97316';
        harmonicColor = '#fca5a5';
      } else if (stability < 30) {
        coreColor = '#ef4444';
        secondaryColor = '#f97316';
        harmonicColor = '#f87171';
      } else if (stability < 60) {
        coreColor = '#f97316';
        secondaryColor = '#eab308';
        harmonicColor = '#fb923c';
      }

      const breathe = (prefersReducedMotion || gameState === STATES.PAUSED) ? 0 : Math.sin(nowSec * 3.1 + idx) * 0.035;
      const r = c.radius * (1 + breathe + c.pulse * 0.15);

      // 1. Balanced ambient reactor lighting halo
      const grad = ctx.createRadialGradient(c.x, c.y, r * 0.15, c.x, c.y, r * 2.05);
      grad.addColorStop(0, `${coreColor}55`);
      grad.addColorStop(0.45, `${secondaryColor}22`);
      grad.addColorStop(1, 'transparent');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(c.x, c.y, r * 2.05, 0, Math.PI * 2);
      ctx.fill();

      // 2. Outer degree-tick containment housing ring
      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.rotate(c.angle * 0.35);
      const tickCount = 24;
      for (let t = 0; t < tickCount; t++) {
        const ang = (Math.PI * 2 * t) / tickCount;
        const innerTick = t % 3 === 0 ? r * 1.56 : r * 1.62;
        const outerTick = r * 1.72;
        ctx.strokeStyle = t % 3 === 0 ? `${coreColor}aa` : `${secondaryColor}55`;
        ctx.lineWidth = t % 3 === 0 ? 2 : 1;
        ctx.beginPath();
        ctx.moveTo(Math.cos(ang) * innerTick, Math.sin(ang) * innerTick);
        ctx.lineTo(Math.cos(ang) * outerTick, Math.sin(ang) * outerTick);
        ctx.stroke();
      }
      ctx.restore();

      // 3. Counter-rotating energy rings + orbital energy nodes
      ctx.save();
      ctx.translate(c.x, c.y);

      // Outer segmented energy ring
      ctx.save();
      ctx.rotate(c.angle);
      ctx.strokeStyle = isSelected ? '#ffffff' : coreColor;
      ctx.lineWidth = isSelected ? 2.8 : 2.2;
      ctx.setLineDash([16, 10]);
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.32, 0, Math.PI * 2);
      ctx.stroke();

      // 4 glowing orbital energy nodes on outer ring
      ctx.setLineDash([]);
      for (let n = 0; n < 4; n++) {
        const na = (Math.PI * 2 * n) / 4;
        const nx = Math.cos(na) * r * 1.32;
        const ny = Math.sin(na) * r * 1.32;
        ctx.fillStyle = isSelected ? '#ffffff' : coreColor;
        ctx.beginPath();
        ctx.arc(nx, ny, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // Middle harmonic purple/state ring rotating in reverse
      ctx.save();
      ctx.rotate(-c.angle * 1.45);
      ctx.strokeStyle = harmonicColor;
      ctx.lineWidth = 2;
      ctx.setLineDash([9, 11]);
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // Inner containment ring
      ctx.strokeStyle = `${secondaryColor}cc`;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.12, 0, Math.PI * 2);
      ctx.stroke();

      ctx.restore();

      // 4. Pulsating central plasma sphere
      const innerGrad = ctx.createRadialGradient(c.x - r * 0.25, c.y - r * 0.25, r * 0.08, c.x, c.y, r);
      innerGrad.addColorStop(0, '#ffffff');
      innerGrad.addColorStop(0.32, coreColor);
      innerGrad.addColorStop(0.72, secondaryColor);
      innerGrad.addColorStop(1, '#07122b');
      ctx.fillStyle = innerGrad;
      ctx.beginPath();
      ctx.arc(c.x, c.y, r, 0, Math.PI * 2);
      ctx.fill();

      // Inner rotating turbine / hex geometry inside core
      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.rotate(c.angle * 1.15);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      for (let h = 0; h < 6; h++) {
        const ha = (Math.PI * 2 * h) / 6;
        const hx = Math.cos(ha) * r * 0.56;
        const hy = Math.sin(ha) * r * 0.56;
        if (h === 0) ctx.moveTo(hx, hy);
        else ctx.lineTo(hx, hy);
      }
      ctx.closePath();
      ctx.stroke();
      ctx.restore();

      if (gameState === STATES.PLAYING && cores.length > 1) {
        ctx.fillStyle = isSelected ? '#00f0ff' : '#94a3b8';
        ctx.font = 'bold 11px Consolas, monospace';
        ctx.textAlign = 'center';
        ctx.fillText(c.label, c.x, Math.min(height - 6, c.y + r * 1.9));
      }
    });

    // Static Obstacles & Hazards
    if (gameState === STATES.PLAYING || gameState === STATES.PAUSED) {
      obstacles.forEach(o => {
        ctx.save();
        ctx.fillStyle = 'rgba(15, 27, 56, 0.92)';
        ctx.strokeStyle = '#3b82f6';
        ctx.lineWidth = 2;
        ctx.beginPath();
        if (typeof ctx.roundRect === 'function') {
          ctx.roundRect(o.x, o.y, o.w, o.h, 8);
        } else {
          ctx.rect(o.x, o.y, o.w, o.h);
        }
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = 'rgba(0, 240, 255, 0.4)';
        ctx.fillRect(o.x + 6, o.y + o.h / 2 - 2, o.w - 12, 4);
        ctx.restore();
      });

      hazards.forEach(h => {
        ctx.save();
        ctx.translate(h.x, h.y);
        ctx.rotate(h.rot);

        const hg = ctx.createRadialGradient(0, 0, 2, 0, 0, h.radius * 1.8);
        hg.addColorStop(0, 'rgba(249, 115, 22, 0.9)');
        hg.addColorStop(1, 'transparent');
        ctx.fillStyle = hg;
        ctx.beginPath();
        ctx.arc(0, 0, h.radius * 1.8, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = h.kind === 'rotor' ? '#ef4444' : '#f97316';
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 1.6;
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

      if (pointer.active) {
        ctx.save();
        ctx.strokeStyle = pointer.hitCooldown > 0 ? '#ef4444' : '#00f0ff';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(pointer.x, pointer.y, 12, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }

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

    particles.forEach(p => {
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });

    if (transitionPulse > 0) {
      ctx.save();
      ctx.fillStyle = `rgba(0, 240, 255, ${transitionPulse * 0.16})`;
      ctx.fillRect(0, 0, width, height);
      ctx.restore();
    }
  }

  const menuParticles = Array.from({ length: 18 }, (_, i) => ({
    angle: (Math.PI * 2 * i) / 18,
    radius: 56 + (i % 3) * 18,
    speed: (i % 2 === 0 ? 1 : -1) * (0.45 + (i % 4) * 0.14),
    size: 1.6 + (i % 3) * 0.9,
    color: i % 3 === 0 ? '#a855f7' : '#00f0ff'
  }));

  function renderMenuReactor(now) {
    if (!menuReactorCtx || !menuReactorCanvas) return;
    const w = menuReactorCanvas.width;
    const h = menuReactorCanvas.height;
    const cx = w / 2;
    const cy = h / 2;
    const t = now * 0.001 * (prefersReducedMotion ? 0.15 : 1);

    menuReactorCtx.clearRect(0, 0, w, h);

    // Outer ambient glow
    const bgGlow = menuReactorCtx.createRadialGradient(cx, cy, 12, cx, cy, 108);
    bgGlow.addColorStop(0, 'rgba(0, 240, 255, 0.34)');
    bgGlow.addColorStop(0.55, 'rgba(59, 130, 246, 0.14)');
    bgGlow.addColorStop(1, 'transparent');
    menuReactorCtx.fillStyle = bgGlow;
    menuReactorCtx.beginPath();
    menuReactorCtx.arc(cx, cy, 108, 0, Math.PI * 2);
    menuReactorCtx.fill();

    // Tick marks ring
    menuReactorCtx.save();
    menuReactorCtx.translate(cx, cy);
    menuReactorCtx.rotate(t * 0.18);
    for (let i = 0; i < 24; i++) {
      const ang = (Math.PI * 2 * i) / 24;
      const r1 = i % 3 === 0 ? 88 : 92;
      const r2 = 98;
      menuReactorCtx.strokeStyle = i % 3 === 0 ? 'rgba(0, 240, 255, 0.65)' : 'rgba(59, 130, 246, 0.35)';
      menuReactorCtx.lineWidth = i % 3 === 0 ? 2 : 1;
      menuReactorCtx.beginPath();
      menuReactorCtx.moveTo(Math.cos(ang) * r1, Math.sin(ang) * r1);
      menuReactorCtx.lineTo(Math.cos(ang) * r2, Math.sin(ang) * r2);
      menuReactorCtx.stroke();
    }
    menuReactorCtx.restore();

    // Rotating energy rings
    menuReactorCtx.save();
    menuReactorCtx.translate(cx, cy);
    menuReactorCtx.rotate(t * 0.9);
    menuReactorCtx.strokeStyle = '#00f0ff';
    menuReactorCtx.lineWidth = 2.6;
    menuReactorCtx.setLineDash([22, 12]);
    menuReactorCtx.beginPath();
    menuReactorCtx.arc(0, 0, 74, 0, Math.PI * 2);
    menuReactorCtx.stroke();

    menuReactorCtx.rotate(-t * 1.9);
    menuReactorCtx.strokeStyle = '#a855f7';
    menuReactorCtx.lineWidth = 2.2;
    menuReactorCtx.setLineDash([12, 14]);
    menuReactorCtx.beginPath();
    menuReactorCtx.arc(0, 0, 58, 0, Math.PI * 2);
    menuReactorCtx.stroke();
    menuReactorCtx.restore();

    // Orbiting particles
    menuParticles.forEach(p => {
      const a = p.angle + t * p.speed;
      const px = cx + Math.cos(a) * p.radius;
      const py = cy + Math.sin(a) * p.radius;
      menuReactorCtx.fillStyle = p.color;
      menuReactorCtx.beginPath();
      menuReactorCtx.arc(px, py, p.size, 0, Math.PI * 2);
      menuReactorCtx.fill();
    });

    // Pulsing central plasma core
    const pulseR = 34 + Math.sin(t * 3.2) * 3.2;
    const coreGrad = menuReactorCtx.createRadialGradient(cx - 8, cy - 8, 4, cx, cy, pulseR);
    coreGrad.addColorStop(0, '#ffffff');
    coreGrad.addColorStop(0.38, '#00f0ff');
    coreGrad.addColorStop(0.78, '#2563eb');
    coreGrad.addColorStop(1, '#09142c');
    menuReactorCtx.fillStyle = coreGrad;
    menuReactorCtx.beginPath();
    menuReactorCtx.arc(cx, cy, pulseR, 0, Math.PI * 2);
    menuReactorCtx.fill();
  }

  let victoryBurst = 0;
  let shutdownProgress = 0;
  let shutdownParticles = [];

  function renderGameOverReactor(now) {
    if (!gameoverReactorCtx || !gameoverReactorCanvas) return;
    const w = gameoverReactorCanvas.width;
    const h = gameoverReactorCanvas.height;
    const cx = w / 2;
    const cy = h / 2;
    const t = now * 0.001;

    shutdownProgress = Math.min(1, shutdownProgress + (prefersReducedMotion ? 0.05 : 0.014));
    const power = 1 - shutdownProgress;

    gameoverReactorCtx.clearRect(0, 0, w, h);

    // Dimming red/orange warning halo
    const halo = gameoverReactorCtx.createRadialGradient(cx, cy, 6, cx, cy, 72);
    halo.addColorStop(0, `rgba(239, 68, 68, ${0.14 + power * 0.26})`);
    halo.addColorStop(0.55, `rgba(249, 115, 22, ${0.06 + power * 0.12})`);
    halo.addColorStop(1, 'transparent');
    gameoverReactorCtx.fillStyle = halo;
    gameoverReactorCtx.beginPath();
    gameoverReactorCtx.arc(cx, cy, 72, 0, Math.PI * 2);
    gameoverReactorCtx.fill();

    // Decelerating containment rings
    const spin = prefersReducedMotion ? 0 : t * (0.2 + power * 1.4);
    gameoverReactorCtx.save();
    gameoverReactorCtx.translate(cx, cy);
    gameoverReactorCtx.rotate(spin);
    gameoverReactorCtx.strokeStyle = `rgba(239, 68, 68, ${0.35 + power * 0.5})`;
    gameoverReactorCtx.lineWidth = 2.2;
    gameoverReactorCtx.setLineDash([14, 10]);
    gameoverReactorCtx.beginPath();
    gameoverReactorCtx.arc(0, 0, 52, 0, Math.PI * 2);
    gameoverReactorCtx.stroke();

    gameoverReactorCtx.rotate(-spin * 1.8);
    gameoverReactorCtx.strokeStyle = `rgba(249, 115, 22, ${0.25 + power * 0.45})`;
    gameoverReactorCtx.lineWidth = 1.8;
    gameoverReactorCtx.setLineDash([8, 12]);
    gameoverReactorCtx.beginPath();
    gameoverReactorCtx.arc(0, 0, 40, 0, Math.PI * 2);
    gameoverReactorCtx.stroke();
    gameoverReactorCtx.restore();

    // Fading ember particles
    shutdownParticles.forEach(p => {
      if (!prefersReducedMotion && p.alpha > 0) {
        p.dist += p.speed * 0.016;
        p.alpha = Math.max(0, p.alpha - 0.008);
      }
      if (p.alpha <= 0.01) return;
      const px = cx + Math.cos(p.angle) * p.dist;
      const py = cy + Math.sin(p.angle) * p.dist;
      gameoverReactorCtx.globalAlpha = p.alpha;
      gameoverReactorCtx.fillStyle = p.color;
      gameoverReactorCtx.beginPath();
      gameoverReactorCtx.arc(px, py, p.size, 0, Math.PI * 2);
      gameoverReactorCtx.fill();
    });
    gameoverReactorCtx.globalAlpha = 1;

    // Powering-down core sphere
    const coreR = 16 + power * 10;
    const coreGrad = gameoverReactorCtx.createRadialGradient(cx - 4, cy - 4, 2, cx, cy, coreR);
    coreGrad.addColorStop(0, power > 0.2 ? '#fca5a5' : '#64748b');
    coreGrad.addColorStop(0.45, `rgba(239, 68, 68, ${0.35 + power * 0.65})`);
    coreGrad.addColorStop(1, '#090914');
    gameoverReactorCtx.fillStyle = coreGrad;
    gameoverReactorCtx.beginPath();
    gameoverReactorCtx.arc(cx, cy, coreR, 0, Math.PI * 2);
    gameoverReactorCtx.fill();
  }

  function renderVictoryReactor(now) {
    if (!victoryReactorCtx || !victoryReactorCanvas) return;
    const w = victoryReactorCanvas.width;
    const h = victoryReactorCanvas.height;
    const cx = w / 2;
    const cy = h / 2;
    const t = now * 0.001 * (prefersReducedMotion ? 0.15 : 1);

    if (victoryBurst > 0) {
      victoryBurst = Math.max(0, victoryBurst - 0.018);
    }

    victoryReactorCtx.clearRect(0, 0, w, h);

    // Celebratory ambient halo
    const halo = victoryReactorCtx.createRadialGradient(cx, cy, 8, cx, cy, 78);
    halo.addColorStop(0, 'rgba(0, 240, 255, 0.42)');
    halo.addColorStop(0.5, 'rgba(168, 85, 247, 0.18)');
    halo.addColorStop(1, 'transparent');
    victoryReactorCtx.fillStyle = halo;
    victoryReactorCtx.beginPath();
    victoryReactorCtx.arc(cx, cy, 78, 0, Math.PI * 2);
    victoryReactorCtx.fill();

    // Expanding energy burst ring on victory entrance
    if (victoryBurst > 0 && !prefersReducedMotion) {
      const burstR = 26 + (1 - victoryBurst) * 54;
      victoryReactorCtx.save();
      victoryReactorCtx.globalAlpha = victoryBurst * 0.85;
      victoryReactorCtx.strokeStyle = '#00f0ff';
      victoryReactorCtx.lineWidth = 3;
      victoryReactorCtx.beginPath();
      victoryReactorCtx.arc(cx, cy, burstR, 0, Math.PI * 2);
      victoryReactorCtx.stroke();
      victoryReactorCtx.restore();
    }

    // Counter-rotating neon cyan & purple rings
    victoryReactorCtx.save();
    victoryReactorCtx.translate(cx, cy);
    victoryReactorCtx.rotate(t * 1.1);
    victoryReactorCtx.strokeStyle = '#00f0ff';
    victoryReactorCtx.lineWidth = 2.4;
    victoryReactorCtx.setLineDash([16, 9]);
    victoryReactorCtx.beginPath();
    victoryReactorCtx.arc(0, 0, 56, 0, Math.PI * 2);
    victoryReactorCtx.stroke();

    victoryReactorCtx.rotate(-t * 2.2);
    victoryReactorCtx.strokeStyle = '#a855f7';
    victoryReactorCtx.lineWidth = 2;
    victoryReactorCtx.setLineDash([10, 10]);
    victoryReactorCtx.beginPath();
    victoryReactorCtx.arc(0, 0, 44, 0, Math.PI * 2);
    victoryReactorCtx.stroke();
    victoryReactorCtx.restore();

    // Orbiting celebration particles
    for (let i = 0; i < 10; i++) {
      const a = (Math.PI * 2 * i) / 10 + t * (i % 2 === 0 ? 0.9 : -0.7);
      const rad = 50 + (i % 3) * 10;
      const px = cx + Math.cos(a) * rad;
      const py = cy + Math.sin(a) * rad;
      victoryReactorCtx.fillStyle = i % 2 === 0 ? '#00f0ff' : '#a855f7';
      victoryReactorCtx.beginPath();
      victoryReactorCtx.arc(px, py, 2.1, 0, Math.PI * 2);
      victoryReactorCtx.fill();
    }

    // Stabilized core sphere
    const pulseR = 25 + (prefersReducedMotion ? 0 : Math.sin(t * 3.5) * 2.5);
    const coreGrad = victoryReactorCtx.createRadialGradient(cx - 6, cy - 6, 3, cx, cy, pulseR);
    coreGrad.addColorStop(0, '#ffffff');
    coreGrad.addColorStop(0.4, '#00f0ff');
    coreGrad.addColorStop(0.78, '#3b82f6');
    coreGrad.addColorStop(1, '#09142c');
    victoryReactorCtx.fillStyle = coreGrad;
    victoryReactorCtx.beginPath();
    victoryReactorCtx.arc(cx, cy, pulseR, 0, Math.PI * 2);
    victoryReactorCtx.fill();
  }

  function loop(now) {
    const dt = Math.min(0.05, (now - lastFrameTime) / 1000);
    lastFrameTime = now;
    update(dt);
    render();
    if (gameState === STATES.MENU) {
      renderMenuReactor(now);
    } else if (gameState === STATES.GAME_COMPLETED) {
      renderVictoryReactor(now);
    } else if (gameState === STATES.GAME_OVER) {
      renderGameOverReactor(now);
    }
    requestAnimationFrame(loop);
  }

  // ==================== LEVEL SELECT & SETTINGS UI ====================
  const levelProgressTextEl = document.getElementById('level-progress-text');
  const levelProgressBarEl = document.getElementById('level-progress-bar');

  function renderLevelSelect() {
    const totalLevels = window.REACTOR_LEVELS.length;
    const completedCount = saveData.completedLevels.length;
    if (levelProgressTextEl) {
      levelProgressTextEl.textContent = `${completedCount} / ${totalLevels} Sectors Stabilized`;
    }
    if (levelProgressBarEl) {
      const pct = Math.min(100, Math.round((completedCount / Math.max(1, totalLevels)) * 100));
      levelProgressBarEl.style.width = `${pct}%`;
    }

    const highlightedIdx = Math.min(saveData.unlockedLevel - 1, Math.max(0, currentLevelIndex));

    levelGridEl.innerHTML = window.REACTOR_LEVELS.map((lvl, idx) => {
      const unlocked = lvl.id <= saveData.unlockedLevel;
      const completed = saveData.completedLevels.includes(lvl.id);
      const isSelected = unlocked && idx === highlightedIdx;
      const cls = [
        'level-card',
        unlocked ? '' : 'locked',
        completed ? 'completed' : '',
        isSelected ? 'is-selected' : ''
      ].filter(Boolean).join(' ');
      const icon = !unlocked ? '🔒' : completed ? '✅' : '⚡';
      const stateText = !unlocked ? 'LOCKED' : completed ? 'COMPLETED' : 'UNLOCKED';
      const stateCls = !unlocked ? 'state-locked' : completed ? 'state-done' : 'state-ready';

      return `<div class="${cls}" style="--card-idx:${idx}" data-level-idx="${idx}"${unlocked ? ` tabindex="0" role="button" aria-label="Sector ${lvl.id}: ${lvl.name} (${stateText})"` : ` aria-disabled="true" aria-label="Sector ${lvl.id}: ${lvl.name} (Locked)"`}>
        <div class="level-card-top">
          <span class="level-num">SECTOR 0${lvl.id}</span>
          <span class="level-status-icon">${icon}</span>
        </div>
        <div class="level-card-name">${lvl.name}</div>
        <div class="level-card-meta">${lvl.patternsRequired} Patterns · ${lvl.timeLimit}s</div>
        <div class="level-card-footer">
          <span class="level-diff">${lvl.difficulty}</span>
          <span class="level-state-badge ${stateCls}">${stateText}</span>
        </div>
      </div>`;
    }).join('');

    levelGridEl.querySelectorAll('.level-card:not(.locked)').forEach(card => {
      const openLevel = () => {
        if (isLevelTransitioning) return;
        isLevelTransitioning = true;
        const targetIdx = Number(card.dataset.levelIdx);
        levelGridEl.querySelectorAll('.level-card').forEach(c => c.classList.remove('is-selected'));
        card.classList.add('is-selected', 'is-launching');
        window.ReactorAudio.playGameStart();
        const delayMs = prefersReducedMotion ? 40 : 140;
        setTimeout(() => {
          startLevel(targetIdx, false);
        }, delayMs);
      };
      card.addEventListener('click', openLevel);
      card.addEventListener('keydown', e => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          openLevel();
        }
      });
    });

    levelGridEl.querySelectorAll('.level-card.locked').forEach(card => {
      card.addEventListener('click', () => {
        window.ReactorAudio.playIncorrect();
        card.classList.remove('shake-locked');
        void card.offsetWidth;
        card.classList.add('shake-locked');
      });
    });
  }

  function applyToggleState(btn, isOn) {
    if (!btn) return;
    btn.textContent = isOn ? 'ON' : 'OFF';
    btn.classList.toggle('btn-toggle-on', isOn);
    btn.classList.toggle('btn-toggle-off', !isOn);
    btn.setAttribute('aria-pressed', String(isOn));
  }

  function syncSoundButtons() {
    const on = saveData.soundEnabled;
    window.ReactorAudio.applySettings({
      soundEnabled: saveData.soundEnabled,
      musicEnabled: saveData.musicEnabled,
      sfxEnabled: saveData.sfxEnabled,
      volume: saveData.volume,
      musicVolume: saveData.musicVolume,
      sfxVolume: saveData.sfxVolume
    });
    if (window.ReactorBackground && typeof window.ReactorBackground.setEnabled === 'function') {
      window.ReactorBackground.setEnabled(saveData.bgAnimationEnabled);
    }

    btnMenuSound.textContent = on ? '🔊 SOUND: ON' : '🔇 SOUND: OFF';
    btnHudSound.textContent = on ? '🔊' : '🔇';
    applyToggleState(btnSettingSound, on);
    applyToggleState(btnSettingMusic, saveData.musicEnabled);
    applyToggleState(btnSettingSfx, saveData.sfxEnabled);

    const volPct = Math.round((saveData.volume ?? 0.7) * 100);
    if (rangeSettingVolume) rangeSettingVolume.value = String(volPct);
    if (settingVolumeValue) settingVolumeValue.textContent = `${volPct}%`;

    const musicPct = Math.round((saveData.musicVolume ?? 0.65) * 100);
    if (rangeSettingMusicVolume) rangeSettingMusicVolume.value = String(musicPct);
    if (settingMusicVolumeValue) settingMusicVolumeValue.textContent = `${musicPct}%`;

    const sfxPct = Math.round((saveData.sfxVolume ?? 0.85) * 100);
    if (rangeSettingSfxVolume) rangeSettingSfxVolume.value = String(sfxPct);
    if (settingSfxVolumeValue) settingSfxVolumeValue.textContent = `${sfxPct}%`;
  }

  let pendingConfirmAction = null;

  function hideSettingsConfirm() {
    pendingConfirmAction = null;
    if (settingsConfirmBar) settingsConfirmBar.classList.add('hidden');
  }

  function showSettingsConfirm(action, message) {
    pendingConfirmAction = action;
    if (settingsConfirmText) settingsConfirmText.textContent = message;
    if (settingsConfirmBar) settingsConfirmBar.classList.remove('hidden');
  }

  function syncSettingsUI() {
    syncSoundButtons();
    applyToggleState(btnSettingBg, saveData.bgAnimationEnabled);
    applyToggleState(btnSettingShake, saveData.shakeEnabled);
    hideSettingsConfirm();
  }

  function toggleSound() {
    saveData.soundEnabled = !saveData.soundEnabled;
    persistSave();
    syncSoundButtons();
    if (saveData.soundEnabled) {
      window.ReactorAudio.playClick();
      if (gameState === STATES.PLAYING) {
        window.ReactorAudio.startMusic();
        window.ReactorAudio.setMusicPaused(false);
      }
    }
  }

  // ==================== INPUT LISTENERS (POINTER EVENTS + KEYBOARD) ====================
  let canvasTapStart = null;

  function updatePointerPos(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    pointer.x = clientX - rect.left;
    pointer.y = clientY - rect.top;
    pointer.active = true;
  }

  canvas.addEventListener('pointerdown', e => {
    if (!e.isPrimary) return;
    updatePointerPos(e.clientX, e.clientY);
    canvasTapStart = { x: e.clientX, y: e.clientY, pointerType: e.pointerType };
  });

  canvas.addEventListener('pointermove', e => {
    if (!e.isPrimary) return;
    if (e.pointerType === 'mouse' || e.buttons > 0) {
      updatePointerPos(e.clientX, e.clientY);
    }
  });

  canvas.addEventListener('pointerup', e => {
    if (!e.isPrimary) return;
    if (canvasTapStart && gameState === STATES.PLAYING && cores.length > 1) {
      const dx = e.clientX - canvasTapStart.x;
      const dy = e.clientY - canvasTapStart.y;
      if (dx * dx + dy * dy <= 196) {
        const rect = canvas.getBoundingClientRect();
        const cx = e.clientX - rect.left;
        const cy = e.clientY - rect.top;
        cores.forEach((c, idx) => {
          if (circleCircleCollide(cx, cy, 12, c.x, c.y, c.radius * 1.65)) {
            window.ReactorAudio.playClick();
            activeTargetIndex = idx % targets.length;
            renderTargetTabs();
            renderActivePattern();
          }
        });
      }
    }
    canvasTapStart = null;
    if (e.pointerType !== 'mouse') {
      pointer.active = false;
    }
  });

  canvas.addEventListener('pointercancel', () => {
    canvasTapStart = null;
    pointer.active = false;
  });

  canvas.addEventListener('pointerleave', e => {
    if (e.pointerType === 'mouse') {
      pointer.active = false;
    }
  });

  // Immediate touch/press visual feedback for all interactive tiles and buttons
  const PRESSABLE_SELECTOR = '.choice-btn, .btn, .icon-btn, .target-tab';
  let activePressedEl = null;

  document.addEventListener('pointerdown', e => {
    if (!e.isPrimary) return;
    const el = e.target && e.target.closest ? e.target.closest(PRESSABLE_SELECTOR) : null;
    if (!el || el.disabled) return;
    if (activePressedEl && activePressedEl !== el) {
      activePressedEl.classList.remove('is-touch-active');
    }
    activePressedEl = el;
    el.classList.add('is-touch-active');
  }, { passive: true });

  function clearPressedEl() {
    if (activePressedEl) {
      activePressedEl.classList.remove('is-touch-active');
      activePressedEl = null;
    }
  }

  document.addEventListener('pointerup', clearPressedEl, { passive: true });
  document.addEventListener('pointercancel', clearPressedEl, { passive: true });

  function togglePause() {
    if (isLevelTransitioning || isResolvingTile) return;
    if (gameState === STATES.PLAYING) {
      window.ReactorAudio.playPause();
      setState(STATES.PAUSED);
    } else if (gameState === STATES.PAUSED) {
      window.ReactorAudio.playResume();
      setState(STATES.PLAYING);
    }
  }

  function isTypingTarget(el) {
    if (!el) return false;
    const tag = el.tagName;
    return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || el.isContentEditable;
  }

  window.addEventListener('keydown', e => {
    if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
    if (isTypingTarget(e.target)) return;

    const key = e.key.toLowerCase();

    if (key === 'm') {
      toggleSound();
      return;
    }

    if (key === 'escape') {
      if (gameState === STATES.PLAYING || gameState === STATES.PAUSED) {
        e.preventDefault();
        togglePause();
      } else if (gameState === STATES.LEVEL_SELECT || gameState === STATES.INSTRUCTIONS || gameState === STATES.SETTINGS) {
        e.preventDefault();
        window.ReactorAudio.playClick();
        setState(STATES.MENU);
      }
      return;
    }

    if (key === 'p' && (gameState === STATES.PLAYING || gameState === STATES.PAUSED)) {
      e.preventDefault();
      togglePause();
      return;
    }

    if (gameState === STATES.PLAYING) {
      if (key >= '1' && key <= '6') {
        const idx = Number(key) - 1;
        setFocusedChoice(idx, false);
        handleChoiceSelection(idx);
      } else if (key === 'arrowright' || key === 'arrowdown') {
        e.preventDefault();
        moveChoiceFocus(1);
      } else if (key === 'arrowleft' || key === 'arrowup') {
        e.preventDefault();
        moveChoiceFocus(-1);
      } else if (key === 'enter' || key === ' ') {
        const active = document.activeElement;
        const onOtherControl = active && (hudEl.contains(active) || targetTabsEl.contains(active));
        if (!onOtherControl) {
          e.preventDefault();
          handleChoiceSelection(focusedChoiceIndex);
        }
      } else if (key === 'tab') {
        if (targets.length > 1) {
          e.preventDefault();
          const dir = e.shiftKey ? -1 : 1;
          activeTargetIndex = (activeTargetIndex + dir + targets.length) % targets.length;
          renderTargetTabs();
          renderActivePattern();
        }
      } else if (key === 'r' && !isLevelTransitioning) {
        window.ReactorAudio.playClick();
        startLevel(currentLevelIndex);
      }
    }
  });

  // ==================== BUTTON WIRING ====================
  document.getElementById('btn-play').addEventListener('click', () => {
    window.ReactorAudio.playGameStart();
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
  if (btnSettingMusic) {
    btnSettingMusic.addEventListener('click', () => {
      saveData.musicEnabled = !saveData.musicEnabled;
      persistSave();
      syncSoundButtons();
      window.ReactorAudio.playClick();
    });
  }
  if (btnSettingSfx) {
    btnSettingSfx.addEventListener('click', () => {
      saveData.sfxEnabled = !saveData.sfxEnabled;
      persistSave();
      syncSoundButtons();
      if (saveData.sfxEnabled) window.ReactorAudio.playClick();
    });
  }
  if (rangeSettingVolume) {
    rangeSettingVolume.addEventListener('input', () => {
      saveData.volume = Number(rangeSettingVolume.value) / 100;
      persistSave();
      syncSoundButtons();
    });
  }
  if (rangeSettingMusicVolume) {
    rangeSettingMusicVolume.addEventListener('input', () => {
      saveData.musicVolume = Number(rangeSettingMusicVolume.value) / 100;
      persistSave();
      syncSoundButtons();
    });
  }
  if (rangeSettingSfxVolume) {
    rangeSettingSfxVolume.addEventListener('input', () => {
      saveData.sfxVolume = Number(rangeSettingSfxVolume.value) / 100;
      persistSave();
      syncSoundButtons();
    });
  }
  if (btnSettingBg) {
    btnSettingBg.addEventListener('click', () => {
      saveData.bgAnimationEnabled = !saveData.bgAnimationEnabled;
      persistSave();
      syncSettingsUI();
      window.ReactorAudio.playClick();
    });
  }
  btnSettingShake.addEventListener('click', () => {
    saveData.shakeEnabled = !saveData.shakeEnabled;
    persistSave();
    syncSettingsUI();
    window.ReactorAudio.playClick();
  });
  if (btnSettingResetDefaults) {
    btnSettingResetDefaults.addEventListener('click', () => {
      window.ReactorAudio.playClick();
      showSettingsConfirm('reset-settings', 'Reset audio and visual settings to defaults?');
    });
  }
  document.getElementById('btn-reset-progress').addEventListener('click', () => {
    window.ReactorAudio.playClick();
    showSettingsConfirm('reset-progress', 'Clear all unlocked sectors, completions, and best score?');
  });
  if (btnSettingsConfirmYes) {
    btnSettingsConfirmYes.addEventListener('click', () => {
      window.ReactorAudio.playClick();
      if (pendingConfirmAction === 'reset-settings') {
        saveData.soundEnabled = true;
        saveData.musicEnabled = true;
        saveData.sfxEnabled = true;
        saveData.volume = 0.7;
        saveData.musicVolume = 0.65;
        saveData.sfxVolume = 0.85;
        saveData.bgAnimationEnabled = true;
        saveData.shakeEnabled = true;
        persistSave();
        syncSettingsUI();
      } else if (pendingConfirmAction === 'reset-progress') {
        saveData = {
          bestScore: 0,
          unlockedLevel: 1,
          completedLevels: [],
          soundEnabled: saveData.soundEnabled,
          musicEnabled: saveData.musicEnabled,
          sfxEnabled: saveData.sfxEnabled,
          volume: saveData.volume,
          musicVolume: saveData.musicVolume,
          sfxVolume: saveData.sfxVolume,
          bgAnimationEnabled: saveData.bgAnimationEnabled,
          shakeEnabled: saveData.shakeEnabled
        };
        persistSave();
        hideSettingsConfirm();
        setState(STATES.MENU);
      }
    });
  }
  if (btnSettingsConfirmNo) {
    btnSettingsConfirmNo.addEventListener('click', () => {
      window.ReactorAudio.playClick();
      hideSettingsConfirm();
    });
  }

  // HUD & Pause buttons
  document.getElementById('btn-hud-pause').addEventListener('click', () => {
    togglePause();
  });
  document.getElementById('btn-hud-restart').addEventListener('click', () => {
    if (gameState !== STATES.PLAYING || isLevelTransitioning) return;
    window.ReactorAudio.playClick();
    startLevel(currentLevelIndex);
  });
  document.getElementById('btn-resume').addEventListener('click', () => {
    if (gameState !== STATES.PAUSED) return;
    window.ReactorAudio.playResume();
    setState(STATES.PLAYING);
  });
  document.getElementById('btn-pause-restart').addEventListener('click', () => {
    if (gameState !== STATES.PAUSED) return;
    window.ReactorAudio.playClick();
    startLevel(currentLevelIndex);
  });
  document.getElementById('btn-pause-levels').addEventListener('click', () => {
    if (gameState !== STATES.PAUSED) return;
    window.ReactorAudio.playClick();
    setState(STATES.LEVEL_SELECT);
  });
  document.getElementById('btn-pause-menu').addEventListener('click', () => {
    if (gameState !== STATES.PAUSED) return;
    window.ReactorAudio.playClick();
    setState(STATES.MENU);
  });

  // Level Completed / Game Over / Game Completed buttons
  btnNextLevel.addEventListener('click', () => {
    if (isLevelTransitioning || gameState !== STATES.LEVEL_COMPLETED) return;
    isLevelTransitioning = true;
    btnNextLevel.disabled = true;
    window.ReactorAudio.playClick();

    const nextIdx = Math.min(7, currentLevelIndex + 1);
    const nextCfg = window.REACTOR_LEVELS[nextIdx];

    if (levelTransitionEl && nextCfg) {
      screens.LEVEL_COMPLETED.classList.add('hidden');
      ltSectorEl.textContent = `SECTOR 0${nextCfg.id}`;
      ltNameEl.textContent = nextCfg.name;
      levelTransitionEl.classList.remove('hidden');

      const fill = levelTransitionEl.querySelector('.transition-bar-fill');
      if (fill) {
        fill.style.animation = 'none';
        void fill.offsetWidth;
        fill.style.animation = '';
      }

      const waitMs = prefersReducedMotion ? 100 : 540;
      levelTransitionTimer = setTimeout(() => {
        levelTransitionTimer = null;
        levelTransitionEl.classList.add('hidden');
        startLevel(nextIdx, true);
      }, waitMs);
    } else {
      startLevel(nextIdx, true);
    }
  });
  document.getElementById('btn-lc-replay').addEventListener('click', () => {
    window.ReactorAudio.playClick();
    startLevel(currentLevelIndex);
  });
  document.getElementById('btn-lc-menu').addEventListener('click', () => {
    window.ReactorAudio.playClick();
    setState(STATES.MENU);
  });

  if (btnRetry) {
    btnRetry.addEventListener('click', () => {
      if (isLevelTransitioning || gameState !== STATES.GAME_OVER) return;
      isLevelTransitioning = true;
      btnRetry.disabled = true;
      window.ReactorAudio.playClick();
      startLevel(currentLevelIndex);
    });
  }
  document.getElementById('btn-go-levels').addEventListener('click', () => {
    if (isLevelTransitioning || gameState !== STATES.GAME_OVER) return;
    window.ReactorAudio.playClick();
    setState(STATES.LEVEL_SELECT);
  });
  document.getElementById('btn-go-menu').addEventListener('click', () => {
    if (isLevelTransitioning || gameState !== STATES.GAME_OVER) return;
    window.ReactorAudio.playClick();
    setState(STATES.MENU);
  });

  if (btnGcPlayAgain) {
    btnGcPlayAgain.addEventListener('click', () => {
      if (isLevelTransitioning || gameState !== STATES.GAME_COMPLETED) return;
      isLevelTransitioning = true;
      btnGcPlayAgain.disabled = true;
      window.ReactorAudio.playClick();
      startLevel(0, false);
    });
  }
  document.getElementById('btn-gc-levels').addEventListener('click', () => {
    if (isLevelTransitioning || gameState !== STATES.GAME_COMPLETED) return;
    window.ReactorAudio.playClick();
    setState(STATES.LEVEL_SELECT);
  });
  document.getElementById('btn-gc-menu').addEventListener('click', () => {
    if (isLevelTransitioning || gameState !== STATES.GAME_COMPLETED) return;
    window.ReactorAudio.playClick();
    setState(STATES.MENU);
  });

  // ==================== BOOTSTRAP ====================
  syncSoundButtons();
  resizeCanvas();
  setState(STATES.MENU);
  requestAnimationFrame(loop);
})();
