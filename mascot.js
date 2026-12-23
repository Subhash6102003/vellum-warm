/**
 * Vellum Mascot Engine ("Nib")
 * Pure SVG + rAF + [data-r] diff-patcher + sharp-edged rounded-polygon morphing
 */

(() => {
  const clamp = (v, min, max) => (v < min ? min : v > max ? max : v);
  const lerp = (a, b, t) => a + (b - a) * t;
  const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);
  const easeInOutCubic = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

  function roundedPolyPath(pts) {
    const n = pts.length;
    if (n < 3) return '';
    let d = '';
    for (let i = 0; i < n; i++) {
      const prev = pts[(i - 1 + n) % n];
      const curr = pts[i];
      const next = pts[(i + 1) % n];
      const r = curr[2] || 0;

      const v1x = prev[0] - curr[0];
      const v1y = prev[1] - curr[1];
      const v2x = next[0] - curr[0];
      const v2y = next[1] - curr[1];
      const len1 = Math.hypot(v1x, v1y) || 1;
      const len2 = Math.hypot(v2x, v2y) || 1;
      const cr = Math.min(r, len1 * 0.45, len2 * 0.45);

      const p1x = curr[0] + (v1x / len1) * cr;
      const p1y = curr[1] + (v1y / len1) * cr;
      const p2x = curr[0] + (v2x / len2) * cr;
      const p2y = curr[1] + (v2y / len2) * cr;

      d += i === 0 ? `M${p1x.toFixed(1)},${p1y.toFixed(1)}` : `L${p1x.toFixed(1)},${p1y.toFixed(1)}`;
      d += `Q${curr[0].toFixed(1)},${curr[1].toFixed(1)},${p2x.toFixed(1)},${p2y.toFixed(1)}`;
    }
    return d + 'Z';
  }

  function lerpPoly(a, b, t) {
    return a.map((pt, i) => [
      lerp(pt[0], b[i][0], t),
      lerp(pt[1], b[i][1], t),
      lerp(pt[2] || 0, b[i][2] || 0, t),
    ]);
  }

  // Crisper low-radius geometry to match Vellum's sharp architectural theme
  const SHAPES = {
    default: {
      face: 1,
      cap: [
        [36, 44, 2], [100, 44, 0], [164, 44, 2],
        [164, 65, 2], [100, 65, 0], [36, 65, 2],
      ],
      body: [
        [44, 72, 2], [116, 72, 2], [156, 103, 3],
        [116, 134, 2], [44, 134, 2], [44, 103, 0],
      ],
      board: [
        [36, 141, 2], [100, 141, 0], [164, 141, 2],
        [164, 162, 2], [100, 162, 0], [36, 162, 2],
      ],
    },
    lens: {
      face: 0.15,
      cap: [
        [56, 38, 18], [94, 38, 18], [130, 56, 16],
        [124, 68, 10], [92, 54, 8], [62, 54, 12],
      ],
      body: [
        [54, 52, 26], [116, 52, 26], [136, 94, 28],
        [112, 130, 26], [56, 126, 26], [42, 88, 26],
      ],
      board: [
        [118, 118, 3], [134, 110, 3], [166, 148, 3],
        [152, 162, 3], [122, 128, 3], [114, 122, 3],
      ],
    },
    pen: {
      face: 0.85,
      cap: [
        [48, 26, 2], [96, 16, 2], [148, 30, 2],
        [144, 46, 2], [96, 34, 2], [52, 42, 2],
      ],
      body: [
        [72, 60, 2], [134, 54, 2], [142, 116, 2],
        [98, 152, 1], [64, 116, 2], [68, 88, 0],
      ],
      board: [
        [40, 158, 1], [96, 158, 0], [156, 158, 1],
        [156, 169, 1], [96, 169, 0], [40, 169, 1],
      ],
    },
    tick: {
      face: 0,
      cap: [
        [56, 112, 2], [72, 98, 2], [92, 120, 1],
        [82, 138, 2], [66, 126, 2], [50, 120, 2],
      ],
      body: [
        [70, 114, 2], [134, 50, 2], [154, 68, 2],
        [88, 142, 2], [70, 128, 2], [66, 120, 1],
      ],
      board: [
        [68, 144, 1], [100, 144, 0], [132, 144, 1],
        [132, 158, 1], [100, 158, 0], [68, 158, 1],
      ],
    },
    bang: {
      face: 0,
      cap: [
        [80, 32, 2], [100, 32, 0], [120, 32, 2],
        [120, 46, 2], [100, 46, 0], [80, 46, 2],
      ],
      body: [
        [82, 54, 2], [118, 54, 2], [112, 118, 2],
        [100, 120, 0], [88, 118, 2], [84, 86, 0],
      ],
      board: [
        [84, 134, 2], [100, 134, 0], [116, 134, 2],
        [116, 162, 2], [100, 162, 0], [84, 162, 2],
      ],
    },
    bars: {
      face: 0,
      cap: [
        [44, 104, 1], [60, 104, 0], [76, 104, 1],
        [76, 162, 1], [60, 162, 0], [44, 162, 1],
      ],
      body: [
        [84, 52, 1], [100, 52, 0], [116, 104, 0],
        [116, 162, 1], [100, 162, 0], [84, 162, 1],
      ],
      board: [
        [124, 78, 1], [140, 78, 0], [156, 78, 1],
        [156, 162, 1], [140, 162, 0], [124, 162, 1],
      ],
    },
    page: {
      face: 0.45,
      cap: [
        [108, 36, 1], [146, 72, 1], [146, 74, 1],
        [108, 74, 1], [106, 56, 0], [106, 36, 1],
      ],
      body: [
        [52, 36, 2], [108, 36, 1], [146, 72, 1],
        [146, 152, 2], [52, 152, 2], [52, 94, 0],
      ],
      board: [
        [68, 128, 1], [100, 128, 0], [130, 128, 1],
        [130, 138, 1], [100, 138, 0], [68, 138, 1],
      ],
    },
    shield: {
      face: 0.55,
      cap: [
        [52, 46, 2], [100, 34, 2], [148, 46, 2],
        [146, 62, 2], [100, 52, 0], [54, 62, 2],
      ],
      body: [
        [50, 58, 2], [100, 50, 0], [150, 58, 2],
        [142, 124, 4], [100, 158, 2], [58, 124, 4],
      ],
      board: [
        [72, 152, 2], [100, 166, 2], [128, 152, 2],
        [124, 162, 2], [100, 174, 2], [76, 162, 2],
      ],
    },
  };

  function createPatcher(svg) {
    const els = new Map();
    const cache = new Map();
    svg.querySelectorAll('[data-r]').forEach((el) => els.set(el.getAttribute('data-r'), el));
    return {
      set(part, attr, val) {
        const key = `${part}.${attr}`;
        if (cache.get(key) === val) return;
        const el = els.get(part);
        if (!el) return;
        el.setAttribute(attr, val);
        cache.set(key, val);
      },
    };
  }

  function createDustPool(nodes) {
    const particles = Array.from(nodes).map((el) => ({
      el, active: false, x: 0, y: 0, vx: 0, vy: 0, life: 0, maxLife: 0.42,
    }));
    return {
      puff(x, y, count = 5) {
        let spawned = 0;
        for (const p of particles) {
          if (p.active) continue;
          if (spawned >= count) break;
          const angle = Math.PI + (Math.random() - 0.5) * 1.9;
          const speed = 40 + Math.random() * 52;
          p.active = true;
          p.x = x + (Math.random() - 0.5) * 12;
          p.y = y - 2;
          p.vx = Math.cos(angle) * speed;
          p.vy = -20 - Math.random() * 32;
          p.life = 0;
          p.maxLife = 0.34 + Math.random() * 0.2;
          spawned++;
        }
      },
      step(dt) {
        for (const p of particles) {
          if (!p.active) continue;
          p.life += dt;
          if (p.life >= p.maxLife) {
            p.active = false;
            p.el.style.opacity = '0';
            continue;
          }
          const t = p.life / p.maxLife;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.vy += 120 * dt;
          const s = lerp(1.05, 0.2, t);
          p.el.style.opacity = (1 - t).toFixed(2);
          p.el.style.transform = `translate3d(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px, 0) scale(${s.toFixed(2)})`;
        }
      },
    };
  }

  const activeBounces = new Map();
  function bounceElement(el, strength = 5) {
    if (!el || activeBounces.has(el)) return;
    const prev = el.style.translate;
    const start = performance.now();
    activeBounces.set(el, true);
    function frame(now) {
      const t = (now - start) / 360;
      if (t >= 1) {
        el.style.translate = prev;
        activeBounces.delete(el);
        return;
      }
      const dy = Math.sin(t * Math.PI * 2.5) * Math.exp(-t * 4.5) * strength;
      el.style.translate = `0 ${dy.toFixed(2)}px`;
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  window.createNibMascot = function createNibMascot(options) {
    const sprite = options.sprite;
    const svg = options.svg;
    const wordsEl = options.wordsEl;
    const dust = createDustPool(options.dustNodes);
    const patch = createPatcher(svg);
    const onTelemetry = options.onTelemetry || (() => {});

    const state = {
      x: 240, y: 240, size: 60, targetSize: 60, facing: 1, squash: 1,
      hopping: false, hopT: 1, hopDur: 0.52, hopHeight: 50,
      fromX: 240, fromY: 240, toX: 240, toY: 240, landEl: null, flipOnHop: false,
      morphFrom: 'default', morphTo: 'default', morphT: 1,
      forcedMorph: null, lastAutoMorph: 'default',
      mouth: 'smile', action: 'read', section: 'hero',
      wordsTimer: 0, nextBlink: 2.3, blinkT: 0,
      pointerX: 0, pointerY: 0, pointerUntil: 0, lookX: 0, lookY: 0,
      reaction: null, reactionT: 0, reactionIndex: 0, ctaCooldown: 0,
      prevScrollY: window.scrollY, scrollVel: 0,
    };

    const REACTIONS = ['gasp', 'bonk', 'tip', 'bounce', 'charge'];

    function setMorph(name) {
      const next = SHAPES[name] ? name : 'default';
      if (state.morphTo === next) return;
      state.morphFrom = state.morphTo;
      state.morphTo = next;
      state.morphT = 0;
    }

    function say(text, duration = 2.4) {
      state.wordsTimer = duration;
      if (text) {
        wordsEl.textContent = text;
        wordsEl.classList.add('is-on');
      } else {
        wordsEl.classList.remove('is-on');
      }
    }

    function getAnchorPos(el, alignX = 0.5, offsetY = 0) {
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return {
        x: r.left + window.scrollX + r.width * alignX,
        y: r.top + window.scrollY + offsetY,
      };
    }

    function hopTo(el, opts = {}) {
      const pos = getAnchorPos(el, opts.alignX ?? 0.5, opts.offsetY ?? 0);
      if (!pos) return;
      const dist = Math.hypot(pos.x - state.x, pos.y - state.y);
      if (dist < 8 && !opts.force) return;

      state.fromX = state.x;
      state.fromY = state.y;
      state.toX = pos.x;
      state.toY = pos.y;
      state.facing = pos.x >= state.x ? 1 : -1;
      state.hopT = 0;
      state.hopDur = opts.duration ?? clamp(0.36 + dist / 1450, 0.34, 0.72);
      state.hopHeight = opts.height ?? clamp(26 + dist * 0.11, 24, 86);
      state.hopping = true;
      state.landEl = el;
      state.flipOnHop = Boolean(opts.flip);
      if (opts.size) state.targetSize = opts.size;
      if (opts.morph) {
        state.lastAutoMorph = opts.morph;
        if (!state.forcedMorph) setMorph(opts.morph);
      }
      if (opts.action) state.action = opts.action;
      if (opts.mouth) state.mouth = opts.mouth;
      if (opts.say !== undefined) say(opts.say, opts.sayDur ?? 2.4);
      dust.puff(state.x, state.y, 4);
    }

    function triggerReaction(name) {
      state.reaction = name;
      state.reactionT = 0;
      if (name === 'gasp') state.mouth = 'o';
      if (name === 'tip') say('Ready when you are', 1.7);
      if (name === 'bounce') dust.puff(state.x, state.y, 5);
      if (name === 'charge') say('On it!', 1.2);
    }

    window.addEventListener(
      'pointermove',
      (e) => {
        state.pointerX = e.pageX;
        state.pointerY = e.pageY;
        state.pointerUntil = performance.now() + 1600;
      },
      { passive: true }
    );

    sprite.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      const name = REACTIONS[state.reactionIndex % REACTIONS.length];
      state.reactionIndex++;
      triggerReaction(name);
    });

    document.querySelectorAll('.cta-primary').forEach((btn) => {
      btn.addEventListener('pointerenter', () => {
        if (performance.now() < state.ctaCooldown) return;
        state.ctaCooldown = performance.now() + 1800;
        triggerReaction('bounce');
      });
      btn.addEventListener('click', () => triggerReaction('win'));
    });

    let lastTime = performance.now();
    let hudTick = 0;

    function tick(now) {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      const tSec = now / 1000;

      const curScrollY = window.scrollY;
      const rawVel = dt > 0 ? (curScrollY - state.prevScrollY) / dt : 0;
      state.prevScrollY = curScrollY;
      state.scrollVel = lerp(state.scrollVel, rawVel, 0.16);
      const velMag = clamp(state.scrollVel / 1800, -1, 1);

      let arcY = 0;
      let hopRot = 0;
      if (state.hopping) {
        state.hopT += dt / state.hopDur;
        if (state.hopT >= 1) {
          state.hopT = 1;
          state.hopping = false;
          state.x = state.toX;
          state.y = state.toY;
          dust.puff(state.x, state.y, 6);
          if (state.landEl) bounceElement(state.landEl, 4.5);
          state.squash = 0.8;
        } else {
          const e = easeInOutCubic(state.hopT);
          state.x = lerp(state.fromX, state.toX, e);
          state.y = lerp(state.fromY, state.toY, e);
          arcY = -Math.sin(state.hopT * Math.PI) * state.hopHeight;
          if (state.flipOnHop) hopRot = state.hopT * 360 * state.facing;
        }
      }

      state.size = lerp(state.size, state.targetSize, 0.11);
      if (state.morphT < 1) state.morphT = Math.min(1, state.morphT + dt * 3.0);
      const mt = easeOutCubic(state.morphT);
      const fromShape = SHAPES[state.morphFrom] || SHAPES.default;
      const toShape = SHAPES[state.morphTo] || SHAPES.default;

      const breathe = Math.sin(tSec * 2.8) * 0.025;
      const sway = Math.sin(tSec * 1.6) * 2.1;
      let reactY = 0;
      let reactRot = 0;
      let reactSquash = 1;
      let capExtraY = 0;
      let capExtraRot = 0;

      if (state.reaction) {
        state.reactionT += dt;
        const rt = state.reactionT;
        if (state.reaction === 'bounce' && rt < 0.5) {
          reactY = -Math.abs(Math.sin((rt / 0.5) * Math.PI * 2)) * 20 * (1 - rt / 0.5);
        } else if (state.reaction === 'win' && rt < 0.65) {
          reactY = -Math.sin((rt / 0.65) * Math.PI) * 46;
          reactRot = easeOutCubic(rt / 0.65) * 360;
        } else if (state.reaction === 'bonk' && rt < 0.4) {
          reactSquash = 0.72 + Math.sin((rt / 0.4) * Math.PI) * 0.32;
        } else if (state.reaction === 'tip' && rt < 0.8) {
          capExtraY = -Math.sin((rt / 0.8) * Math.PI) * 16;
          capExtraRot = Math.sin((rt / 0.8) * Math.PI) * 14;
        } else if (state.reaction === 'gasp' && rt < 0.48) {
          reactY = -Math.sin((rt / 0.48) * Math.PI) * 14;
          reactSquash = 1.1;
        } else if (state.reaction === 'charge' && rt < 0.48) {
          reactRot = Math.sin(rt * 34) * 7;
        } else {
          state.reaction = null;
        }
      }

      state.squash = lerp(state.squash, 1 + Math.abs(velMag) * 0.13 + breathe, 0.18);
      const sx = (1 / Math.sqrt(Math.max(0.68, state.squash * reactSquash))) * (state.size / 187);
      const sy = state.squash * reactSquash * (state.size / 187);
      const totalRot = sway + hopRot + reactRot + velMag * 7;

      state.nextBlink -= dt;
      let blinkClosed = 0;
      if (state.nextBlink <= 0) {
        state.blinkT += dt;
        if (state.blinkT < 0.15) blinkClosed = Math.sin((state.blinkT / 0.15) * Math.PI);
        else {
          state.blinkT = 0;
          state.nextBlink = 2.2 + Math.random() * 2.0;
        }
      }

      const trackingPointer = now < state.pointerUntil;
      let targetLookX = 0;
      let targetLookY = 0;
      if (trackingPointer) {
        const dx = state.pointerX - state.x;
        const dy = state.pointerY - (state.y - state.size * 0.48);
        const dist = Math.hypot(dx, dy) || 1;
        const mag = clamp(dist / 90, 0, 1) * 4.2;
        targetLookX = (dx / dist) * mag * state.facing;
        targetLookY = (dy / dist) * mag;
      } else if (state.action === 'read') {
        targetLookX = Math.sin(tSec * 3.4) * 3.2;
        targetLookY = 1.5;
      } else if (state.action === 'pen') {
        targetLookX = 1.6;
        targetLookY = 3.0;
      }
      state.lookX = lerp(state.lookX, targetLookX, 0.2);
      state.lookY = lerp(state.lookY, targetLookY, 0.2);

      patch.set('capShape', 'd', roundedPolyPath(lerpPoly(fromShape.cap, toShape.cap, mt)));
      patch.set('bodyShape', 'd', roundedPolyPath(lerpPoly(fromShape.body, toShape.body, mt)));
      patch.set('boardShape', 'd', roundedPolyPath(lerpPoly(fromShape.board, toShape.board, mt)));

      const capLag = -velMag * 12 + Math.sin(tSec * 2.8 - 0.5) * 2 + capExtraY;
      patch.set('capFly', 'transform', `translate(0 ${capLag.toFixed(1)}) rotate(${capExtraRot.toFixed(1)} 100 55)`);
      patch.set('boardFly', 'transform', `translate(0 ${(velMag * 10).toFixed(1)})`);
      patch.set('face', 'opacity', lerp(fromShape.face, toShape.face, mt).toFixed(2));

      patch.set('pupilL', 'cx', (76 + state.lookX).toFixed(1));
      patch.set('pupilL', 'cy', (96 + state.lookY).toFixed(1));
      patch.set('glintL', 'cx', (78 + state.lookX).toFixed(1));
      patch.set('glintL', 'cy', (93.5 + state.lookY).toFixed(1));
      patch.set('pupilR', 'cx', (110 + state.lookX).toFixed(1));
      patch.set('pupilR', 'cy', (96 + state.lookY).toFixed(1));
      patch.set('glintR', 'cx', (112 + state.lookX).toFixed(1));
      patch.set('glintR', 'cy', (93.5 + state.lookY).toFixed(1));

      const lidH = (blinkClosed * 22).toFixed(1);
      patch.set('lidL', 'd', blinkClosed > 0.05 ? `M64,85 h24 v${lidH} h-24 Z` : '');
      patch.set('lidR', 'd', blinkClosed > 0.05 ? `M98,85 h24 v${lidH} h-24 Z` : '');

      const activeMouth = Math.abs(velMag) > 0.25 ? 'o' : state.mouth;
      let mouthD = 'M86 112 Q93 118 100 112';
      if (activeMouth === 'o') mouthD = 'M90 114 A4 4 0 1 0 98 114 A4 4 0 1 0 90 114';
      else if (activeMouth === 'flat') mouthD = 'M86 114 L100 114';
      else if (activeMouth === 'grin') mouthD = 'M83 111 Q93 123 103 111';
      patch.set('mouth', 'd', mouthD);

      const drawX = state.x - 220 * 0.49;
      const drawY = state.y - 220 * 0.85 + arcY + reactY;
      sprite.style.transform = `translate3d(${drawX.toFixed(1)}px, ${drawY.toFixed(1)}px, 0) rotate(${totalRot.toFixed(1)}deg) scale(${(sx * state.facing).toFixed(3)}, ${sy.toFixed(3)})`;

      if (state.wordsTimer > 0) {
        state.wordsTimer -= dt;
        if (state.wordsTimer <= 0) wordsEl.classList.remove('is-on');
      }
      wordsEl.style.transform = `translate3d(${(state.x + state.size * 0.48).toFixed(1)}px, ${(state.y - state.size * 0.96 + arcY + reactY).toFixed(1)}px, 0)`;

      dust.step(dt);

      hudTick += dt;
      if (hudTick > 0.1) {
        hudTick = 0;
        onTelemetry({
          section: state.section,
          morph: state.morphTo,
          action: state.action,
          vel: state.scrollVel,
          trackingPointer,
        });
      }

      requestAnimationFrame(tick);
    }

    requestAnimationFrame(tick);

    return {
      hopTo,
      setMorph,
      setSection(name) {
        state.section = name;
      },
      setForcedMorph(name) {
        state.forcedMorph = name === 'auto' ? null : name;
        setMorph(state.forcedMorph || state.lastAutoMorph || 'default');
      },
      say,
      triggerReaction,
      snapTo(el, opts = {}) {
        const pos = getAnchorPos(el, opts.alignX ?? 0.5, opts.offsetY ?? 0);
        if (!pos) return;
        state.x = pos.x;
        state.y = pos.y;
        state.size = opts.size ?? 60;
        state.targetSize = opts.size ?? 60;
      },
    };
  };
})();
