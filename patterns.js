/* =========================================================
   PATTERN REACTOR — Pattern Generation & Validation Engine
   ========================================================= */
(function (global) {
  'use strict';

  const COLORS = [
    { id: 'cyan', hex: '#00f0ff', label: 'Cyan' },
    { id: 'blue', hex: '#3b82f6', label: 'Blue' },
    { id: 'purple', hex: '#a855f7', label: 'Purple' },
    { id: 'orange', hex: '#f97316', label: 'Orange' },
    { id: 'green', hex: '#22c55e', label: 'Green' },
    { id: 'red', hex: '#ef4444', label: 'Red' }
  ];

  const SHAPES = ['circle', 'triangle', 'square', 'diamond', 'hex', 'star'];
  const SYMBOLS = ['⚡', '◈', '✦', '❖', '⬡', '☀'];

  function randInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  function shuffle(arr) {
    const copy = arr.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function pickDistinct(arr, count) {
    return shuffle(arr).slice(0, count);
  }

  function tokenKey(t) {
    return `${t.kind}|${t.shape || ''}|${t.color ? t.color.id : ''}|${t.value ?? ''}|${t.rot ?? 0}`;
  }

  function makeShapeToken(shape, color, rot = 0) {
    return { kind: 'shape', shape, color, rot };
  }

  function makeNumberToken(value, color) {
    return { kind: 'number', value, color };
  }

  function makeSymbolToken(value, color) {
    return { kind: 'symbol', value, color };
  }

  function makeArrowToken(rot, color) {
    return { kind: 'arrow', shape: 'arrow', color, rot: ((rot % 360) + 360) % 360 };
  }

  function makeDotsToken(value, color) {
    return { kind: 'dots', value, color };
  }

  function buildDistractors(answer, pool, choiceCount) {
    const seen = new Set([tokenKey(answer)]);
    const choices = [answer];

    for (const candidate of shuffle(pool)) {
      if (choices.length >= choiceCount) break;
      const key = tokenKey(candidate);
      if (!seen.has(key)) {
        seen.add(key);
        choices.push(candidate);
      }
    }

    // Fallback: mutate color or value if pool was small
    let guard = 0;
    while (choices.length < choiceCount && guard < 40) {
      guard++;
      let fallback;
      if (answer.kind === 'number') {
        const delta = (guard % 2 === 0 ? 1 : -1) * (Math.floor(guard / 2) + 1);
        fallback = makeNumberToken(answer.value + delta, answer.color);
      } else if (answer.kind === 'arrow') {
        fallback = makeArrowToken(answer.rot + guard * 45, answer.color);
      } else if (answer.kind === 'dots') {
        fallback = makeDotsToken(((answer.value + guard - 1) % 6) + 1, answer.color);
      } else if (answer.kind === 'symbol') {
        fallback = makeSymbolToken(SYMBOLS[guard % SYMBOLS.length], COLORS[guard % COLORS.length]);
      } else {
        fallback = makeShapeToken(SHAPES[guard % SHAPES.length], COLORS[(guard + 1) % COLORS.length], 0);
      }
      const key = tokenKey(fallback);
      if (!seen.has(key)) {
        seen.add(key);
        choices.push(fallback);
      }
    }

    return shuffle(choices);
  }

  function generatePuzzle(allowedTypes, choiceCount = 4, allowMiddleMissing = false) {
    const type = allowedTypes[randInt(0, allowedTypes.length - 1)];
    let sequence = [];
    let hint = 'Identify the missing element';
    let pool = [];
    let missingIndex = -1;

    if (type === 'alternating') {
      const [c1, c2] = pickDistinct(COLORS, 2);
      const shape = SHAPES[randInt(0, 2)];
      const a = makeShapeToken(shape, c1);
      const b = makeShapeToken(shape, c2);
      sequence = [a, b, a, b, a];
      missingIndex = 4;
      hint = 'Alternating 2-step color pattern';
      pool = COLORS.map(c => makeShapeToken(shape, c));
    } else if (type === 'shape_color') {
      const [c1, c2, c3] = pickDistinct(COLORS, 3);
      const [s1, s2] = pickDistinct(SHAPES, 2);
      const a = makeShapeToken(s1, c1);
      const b = makeShapeToken(s2, c2);
      sequence = [a, b, a, b, a, b];
      missingIndex = allowMiddleMissing && Math.random() < 0.35 ? 3 : 5;
      hint = 'Alternating shape & color sequence';
      pool = [
        makeShapeToken(s1, c2),
        makeShapeToken(s2, c1),
        makeShapeToken(s1, c3),
        makeShapeToken(s2, c3),
        a, b
      ];
    } else if (type === 'cycle3') {
      const [c1, c2, c3] = pickDistinct(COLORS, 3);
      const [s1, s2, s3] = pickDistinct(SHAPES, 3);
      const a = makeShapeToken(s1, c1);
      const b = makeShapeToken(s2, c2);
      const c = makeShapeToken(s3, c3);
      sequence = [a, b, c, a, b, c];
      missingIndex = allowMiddleMissing && Math.random() < 0.35 ? 4 : 5;
      hint = '3-step repeating cycle';
      pool = [a, b, c, makeShapeToken(s1, c2), makeShapeToken(s2, c3), makeShapeToken(s3, c1)];
    } else if (type === 'aabb') {
      const [c1, c2, c3] = pickDistinct(COLORS, 3);
      const [s1, s2] = pickDistinct(SHAPES, 2);
      const a = makeShapeToken(s1, c1);
      const b = makeShapeToken(s2, c2);
      sequence = [a, a, b, b, a, a, b];
      missingIndex = 6;
      hint = 'Paired (A-A-B-B) sequence';
      pool = [a, b, makeShapeToken(s1, c3), makeShapeToken(s2, c1), makeShapeToken(s1, c2)];
    } else if (type === 'numeric_cycle') {
      const len = randInt(3, 4);
      const start = randInt(1, 3);
      const color = COLORS[randInt(0, COLORS.length - 1)];
      const base = Array.from({ length: len }, (_, i) => makeNumberToken(start + i, color));
      sequence = [...base, ...base].slice(0, len * 2);
      missingIndex = sequence.length - 1;
      hint = 'Repeating numeric cycle';
      pool = Array.from({ length: 7 }, (_, i) => makeNumberToken(start + i, color));
    } else if (type === 'numeric_arith') {
      const step = pickDistinct([2, 3, 4, 5, -2, -3], 1)[0];
      const start = step > 0 ? randInt(1, 6) : randInt(16, 24);
      const color = COLORS[randInt(0, 3)];
      sequence = Array.from({ length: 5 }, (_, i) => makeNumberToken(start + i * step, color));
      missingIndex = allowMiddleMissing && Math.random() < 0.4 ? 2 : 4;
      hint = 'Arithmetic progression';
      const ansVal = sequence[missingIndex].value;
      pool = [-4, -2, -1, 1, 2, 4, 6].map(d => makeNumberToken(ansVal + d, color));
    } else if (type === 'rotation') {
      const stepDeg = Math.random() < 0.5 ? 90 : 45;
      const startDeg = randInt(0, 3) * 90;
      const color = COLORS[randInt(0, 3)];
      sequence = Array.from({ length: 5 }, (_, i) => makeArrowToken(startDeg + i * stepDeg, color));
      missingIndex = 4;
      hint = `Rotating vector (+${stepDeg}° per step)`;
      pool = [0, 45, 90, 135, 180, 225, 270, 315].map(deg => makeArrowToken(deg, color));
    } else if (type === 'reverse_mirror') {
      const [c1, c2, c3] = pickDistinct(COLORS, 3);
      const [sym1, sym2, sym3] = pickDistinct(SYMBOLS, 3);
      const a = makeSymbolToken(sym1, c1);
      const b = makeSymbolToken(sym2, c2);
      const c = makeSymbolToken(sym3, c3);
      sequence = [a, b, c, c, b, a];
      missingIndex = allowMiddleMissing && Math.random() < 0.35 ? 4 : 5;
      hint = 'Mirrored / reverse symmetry';
      pool = [a, b, c, makeSymbolToken(sym1, c2), makeSymbolToken(sym2, c3), makeSymbolToken(sym3, c1)];
    } else if (type === 'growing_dots') {
      const color = COLORS[randInt(0, 3)];
      const reverse = Math.random() < 0.35;
      const nums = reverse ? [5, 4, 3, 2, 1] : [1, 2, 3, 4, 5];
      sequence = nums.map(n => makeDotsToken(n, color));
      missingIndex = allowMiddleMissing && Math.random() < 0.35 ? 2 : 4;
      hint = reverse ? 'Decreasing quantum nodes' : 'Increasing quantum nodes';
      pool = [1, 2, 3, 4, 5, 6].map(n => makeDotsToken(n, color));
    }

    const answer = sequence[missingIndex];
    const choices = buildDistractors(answer, pool, choiceCount);

    const puzzle = {
      type,
      hint,
      sequence,
      missingIndex,
      answer,
      answerKey: tokenKey(answer),
      choices
    };

    if (!validatePuzzle(puzzle)) {
      return generatePuzzle(['alternating'], choiceCount, false);
    }
    return puzzle;
  }

  function validatePuzzle(puzzle) {
    if (!puzzle || !Array.isArray(puzzle.sequence) || puzzle.sequence.length < 4) return false;
    const keys = puzzle.choices.map(tokenKey);
    const unique = new Set(keys);
    return unique.size === puzzle.choices.length && unique.has(puzzle.answerKey);
  }

  function renderShapeSVG(shape, hex, rot = 0) {
    const style = `transform: rotate(${rot}deg);`;
    let inner = '';
    if (shape === 'circle') {
      inner = `<circle cx="20" cy="20" r="13" fill="${hex}" stroke="#ffffff" stroke-width="1.8" />`;
    } else if (shape === 'triangle') {
      inner = `<polygon points="20,5 35,33 5,33" fill="${hex}" stroke="#ffffff" stroke-width="1.8" stroke-linejoin="round" />`;
    } else if (shape === 'square') {
      inner = `<rect x="7" y="7" width="26" height="26" rx="4" fill="${hex}" stroke="#ffffff" stroke-width="1.8" />`;
    } else if (shape === 'diamond') {
      inner = `<polygon points="20,4 35,20 20,36 5,20" fill="${hex}" stroke="#ffffff" stroke-width="1.8" stroke-linejoin="round" />`;
    } else if (shape === 'hex') {
      inner = `<polygon points="20,4 34,12 34,28 20,36 6,28 6,12" fill="${hex}" stroke="#ffffff" stroke-width="1.8" stroke-linejoin="round" />`;
    } else if (shape === 'star') {
      inner = `<polygon points="20,3 24.5,14 36,15 27,22.5 29.8,34 20,28 10.2,34 13,22.5 4,15 15.5,14" fill="${hex}" stroke="#ffffff" stroke-width="1.5" stroke-linejoin="round" />`;
    } else if (shape === 'arrow') {
      inner = `<path d="M20 5 L32 18 L24 18 L24 34 L16 34 L16 18 L8 18 Z" fill="${hex}" stroke="#ffffff" stroke-width="1.6" stroke-linejoin="round" />`;
    }
    return `<svg width="36" height="36" viewBox="0 0 40 40" style="${style}" aria-hidden="true">${inner}</svg>`;
  }

  function renderDotsSVG(count, hex) {
    const coords = {
      1: [[20, 20]],
      2: [[13, 20], [27, 20]],
      3: [[20, 11], [12, 27], [28, 27]],
      4: [[13, 13], [27, 13], [13, 27], [27, 27]],
      5: [[12, 12], [28, 12], [20, 20], [12, 28], [28, 28]],
      6: [[13, 10], [27, 10], [13, 20], [27, 20], [13, 30], [27, 30]]
    }[count] || [[20, 20]];
    const circles = coords.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4.2" fill="${hex}" stroke="#fff" stroke-width="1" />`).join('');
    return `<svg width="36" height="36" viewBox="0 0 40 40" aria-hidden="true">${circles}</svg>`;
  }

  function renderTokenHTML(token) {
    const hex = token.color ? token.color.hex : '#00f0ff';
    if (token.kind === 'shape' || token.kind === 'arrow') {
      return renderShapeSVG(token.shape, hex, token.rot || 0);
    }
    if (token.kind === 'dots') {
      return renderDotsSVG(token.value, hex);
    }
    if (token.kind === 'number') {
      return `<span style="color:${hex}; font-family:var(--font-mono); font-size:1.35rem; font-weight:800; text-shadow:0 0 8px ${hex}88;">${token.value}</span>`;
    }
    if (token.kind === 'symbol') {
      return `<span style="color:${hex}; font-size:1.45rem; text-shadow:0 0 10px ${hex}99;">${token.value}</span>`;
    }
    return '?';
  }

  global.PatternEngine = {
    generatePuzzle,
    validatePuzzle,
    tokenKey,
    renderTokenHTML
  };
})(window);
