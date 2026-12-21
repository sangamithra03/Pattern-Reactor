/* =========================================================
   PATTERN REACTOR — Animated Space & Particle Background
   ========================================================= */
(function (global) {
  'use strict';

  const canvas = document.getElementById('bg-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');

  const reducedMotionQuery = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  let prefersReducedMotion = reducedMotionQuery ? reducedMotionQuery.matches : false;
  if (reducedMotionQuery && typeof reducedMotionQuery.addEventListener === 'function') {
    reducedMotionQuery.addEventListener('change', e => {
      prefersReducedMotion = e.matches;
    });
  }

  let width = window.innerWidth;
  let height = window.innerHeight;
  let dpr = Math.min(window.devicePixelRatio || 1, 2);
  let stars = [];
  let energyParticles = [];
  let pulses = [];
  let warningAlpha = 0;
  let boostTimer = 0;
  let rafId = null;
  let enabled = true;
  let lastTime = performance.now();

  function isMobileViewport() {
    return width <= 768;
  }

  function createEntities() {
    const smallMobile = width <= 400;
    const mobile = isMobileViewport();
    const starCount = smallMobile ? 18 : mobile ? 26 : 54;
    const particleCount = smallMobile ? 10 : mobile ? 16 : 30;

    stars = Array.from({ length: starCount }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: 0.6 + Math.random() * 1.4,
      baseAlpha: 0.2 + Math.random() * 0.55,
      twinkleSpeed: 0.8 + Math.random() * 1.8,
      phase: Math.random() * Math.PI * 2,
      color: Math.random() < 0.7 ? '#e2e8f0' : '#7dd3fc'
    }));

    energyParticles = Array.from({ length: particleCount }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 14,
      vy: -(8 + Math.random() * 18),
      r: 1.5 + Math.random() * 2.4,
      alpha: 0.18 + Math.random() * 0.42,
      phase: Math.random() * Math.PI * 2,
      color: Math.random() < 0.65 ? '#00f0ff' : '#3b82f6'
    }));
  }

  function resize() {
    width = window.innerWidth;
    height = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    createEntities();
  }

  function trigger(type) {
    if (!enabled || prefersReducedMotion) return;
    if (type === 'select') {
      boostTimer = 0.45;
      pulses.push({
        x: width * 0.5,
        y: height * 0.45,
        r: 20,
        maxR: Math.max(width, height) * 0.48,
        alpha: 0.22,
        color: '#00f0ff'
      });
    } else if (type === 'complete') {
      boostTimer = 0.9;
      pulses.push({
        x: width * 0.5,
        y: height * 0.45,
        r: 30,
        maxR: Math.max(width, height) * 0.8,
        alpha: 0.34,
        color: '#22c55e'
      });
    } else if (type === 'error') {
      warningAlpha = 0.24;
    }
  }

  function update(dt) {
    if (boostTimer > 0) boostTimer = Math.max(0, boostTimer - dt);
    if (warningAlpha > 0) warningAlpha = Math.max(0, warningAlpha - dt * 0.7);

    if (prefersReducedMotion) return;

    const speedMult = boostTimer > 0 ? 1.85 : 1;
    energyParticles.forEach(p => {
      p.x += p.vx * dt * speedMult;
      p.y += p.vy * dt * speedMult;
      p.phase += dt * 1.4;

      if (p.y < -10) {
        p.y = height + 10;
        p.x = Math.random() * width;
      }
      if (p.x < -10) p.x = width + 10;
      if (p.x > width + 10) p.x = -10;
    });

    for (let i = pulses.length - 1; i >= 0; i--) {
      const pulse = pulses[i];
      pulse.r += (pulse.maxR - pulse.r) * dt * 2.8;
      pulse.alpha -= dt * 0.42;
      if (pulse.alpha <= 0.01) pulses.splice(i, 1);
    }
  }

  function render(now) {
    const t = now * 0.001;
    ctx.clearRect(0, 0, width, height);

    // Subtle moving gradient aura
    const driftX = prefersReducedMotion ? 0 : Math.sin(t * 0.18) * width * 0.08;
    const driftY = prefersReducedMotion ? 0 : Math.cos(t * 0.15) * height * 0.06;
    const nebula = ctx.createRadialGradient(
      width * 0.5 + driftX,
      height * 0.36 + driftY,
      20,
      width * 0.5,
      height * 0.5,
      Math.max(width, height) * 0.75
    );
    nebula.addColorStop(0, 'rgba(0, 240, 255, 0.07)');
    nebula.addColorStop(0.45, 'rgba(37, 99, 235, 0.06)');
    nebula.addColorStop(1, 'transparent');
    ctx.fillStyle = nebula;
    ctx.fillRect(0, 0, width, height);

    // Distant twinkling stars
    stars.forEach(s => {
      const twinkle = prefersReducedMotion ? 1 : 0.6 + 0.4 * Math.sin(t * s.twinkleSpeed + s.phase);
      ctx.globalAlpha = s.baseAlpha * twinkle;
      ctx.fillStyle = s.color;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    });

    // Floating glowing energy particles
    energyParticles.forEach(p => {
      const fade = prefersReducedMotion ? 1 : 0.55 + 0.45 * Math.sin(p.phase);
      ctx.globalAlpha = p.alpha * fade;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();

      ctx.globalAlpha = p.alpha * fade * 0.35;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r * 2.4, 0, Math.PI * 2);
      ctx.fill();
    });

    // Interactive background pulse waves
    pulses.forEach(pulse => {
      ctx.globalAlpha = Math.max(0, pulse.alpha);
      ctx.strokeStyle = pulse.color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(pulse.x, pulse.y, pulse.r, 0, Math.PI * 2);
      ctx.stroke();
    });

    // Subtle warning vignette for incorrect answers
    if (warningAlpha > 0) {
      const warnGrad = ctx.createRadialGradient(
        width * 0.5,
        height * 0.5,
        Math.min(width, height) * 0.25,
        width * 0.5,
        height * 0.5,
        Math.max(width, height) * 0.72
      );
      warnGrad.addColorStop(0, 'transparent');
      warnGrad.addColorStop(1, `rgba(239, 68, 68, ${warningAlpha})`);
      ctx.globalAlpha = 1;
      ctx.fillStyle = warnGrad;
      ctx.fillRect(0, 0, width, height);
    }

    ctx.globalAlpha = 1;
  }

  function setEnabled(val) {
    enabled = Boolean(val);
    const appEl = document.getElementById('app');
    if (appEl) appEl.classList.toggle('bg-static', !enabled);

    if (!enabled) {
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
      pulses = [];
      warningAlpha = 0;
      ctx.clearRect(0, 0, width, height);
    } else {
      startLoop();
    }
  }

  function loop(now) {
    if (document.hidden || !enabled) {
      rafId = null;
      return;
    }
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;
    update(dt);
    render(now);
    rafId = requestAnimationFrame(loop);
  }

  function startLoop() {
    if (rafId !== null || document.hidden || !enabled) return;
    lastTime = performance.now();
    rafId = requestAnimationFrame(loop);
  }

  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && enabled) {
      startLoop();
    } else if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
  });

  window.addEventListener('resize', () => {
    resize();
    if (!enabled) ctx.clearRect(0, 0, width, height);
  });

  resize();
  startLoop();

  global.ReactorBackground = { trigger, setEnabled };
})(window);
