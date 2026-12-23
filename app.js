/**
 * Vellum Single-Page Choreography & Warm Drafting Lattice
 */

(() => {
  // Interactive 24px lattice highlight
  const latticeEl = document.getElementById('lattice-highlight');
  const GRID = 24;
  window.addEventListener(
    'pointermove',
    (e) => {
      const gx = Math.floor(e.clientX / GRID) * GRID;
      const gy = Math.floor(e.clientY / GRID) * GRID;
      latticeEl.style.transform = `translate3d(${gx}px, ${gy}px, 0)`;
      latticeEl.style.opacity = '1';
    },
    { passive: true }
  );
  window.addEventListener('pointerleave', () => {
    latticeEl.style.opacity = '0';
  });

  // Telemetry HUD
  const hudToggle = document.getElementById('hud-toggle');
  const hudPanel = document.getElementById('hud-panel');
  const hudMini = document.getElementById('hud-mini');
  const hudSection = document.getElementById('hud-section');
  const hudMorph = document.getElementById('hud-morph');
  const hudAction = document.getElementById('hud-action');
  const hudVel = document.getElementById('hud-vel');
  const hudEye = document.getElementById('hud-eye');

  hudToggle.addEventListener('click', () => {
    const open = hudPanel.hasAttribute('hidden');
    if (open) hudPanel.removeAttribute('hidden');
    else hudPanel.setAttribute('hidden', '');
    hudToggle.setAttribute('aria-expanded', String(open));
  });

  const nib = window.createNibMascot({
    sprite: document.getElementById('nib-sprite'),
    svg: document.getElementById('nib-svg'),
    wordsEl: document.getElementById('nib-words'),
    dustNodes: document.querySelectorAll('.nib-dust'),
    onTelemetry(t) {
      hudMini.textContent = `${t.section} • ${t.morph}`;
      hudSection.textContent = t.section;
      hudMorph.textContent = t.morph;
      hudAction.textContent = t.action;
      hudVel.textContent = `${t.vel.toFixed(0)} px/s`;
      hudEye.textContent = t.trackingPointer ? 'pointer' : 'auto';
    },
  });

  document.querySelectorAll('.hud-morph-grid .chip').forEach((chip) => {
    chip.addEventListener('click', () => {
      document.querySelectorAll('.hud-morph-grid .chip').forEach((c) => c.classList.remove('is-active'));
      chip.classList.add('is-active');
      nib.setForcedMorph(chip.getAttribute('data-morph'));
    });
  });

  // Hero elements
  const colClip = document.getElementById('hero-col-clip');
  const colConnect = document.getElementById('hero-col-connect');
  const colCite = document.getElementById('hero-col-cite');
  const mark1 = document.getElementById('hero-mark-1');
  const matchCount = document.getElementById('hero-match-count');
  const citeState = document.getElementById('hero-cite-state');
  const lines = [
    document.getElementById('hero-line-1'),
    document.getElementById('hero-line-2'),
    document.getElementById('hero-line-3'),
  ];
  const cites = [
    document.getElementById('hero-cite-1'),
    document.getElementById('hero-cite-2'),
    document.getElementById('hero-cite-3'),
  ];

  function resetHero() {
    mark1.classList.remove('is-lit');
    lines.forEach((l) => l.classList.remove('is-lit'));
    cites.forEach((c) => {
      c.classList.remove('is-lit');
      c.querySelector('strong').textContent = '—';
    });
    matchCount.textContent = '0 links';
    citeState.textContent = 'PENDING';
  }

  nib.snapTo(colClip, { alignX: 0.72, offsetY: 0, size: 62 });

  const SHOWREELS = {
    hero: [
      () => {
        resetHero();
        mark1.classList.add('is-lit');
        nib.hopTo(colClip, { alignX: 0.74, offsetY: 0, morph: 'lens', action: 'read', mouth: 'flat', size: 62, say: 'Reading clip', sayDur: 1.7 });
      },
      () => {
        lines[0].classList.add('is-lit');
        lines[1].classList.add('is-lit');
        lines[2].classList.add('is-lit');
        matchCount.textContent = '3 links';
        nib.hopTo(colConnect, { alignX: 0.52, offsetY: 0, morph: 'pen', action: 'pen', mouth: 'smile', size: 62, say: '3 linked!', sayDur: 1.7 });
      },
      () => {
        cites.forEach((c) => {
          c.classList.add('is-lit');
          c.querySelector('strong').textContent = c.querySelector('strong').dataset.fill;
        });
        citeState.textContent = 'VERIFIED';
        nib.hopTo(colCite, { alignX: 0.72, offsetY: 0, morph: 'tick', action: 'done', mouth: 'grin', size: 60, flip: true, say: 'Cited!', sayDur: 1.9 });
      },
    ],

    capture: [
      () => {
        nib.hopTo(document.getElementById('cap-q1'), { alignX: 0.94, offsetY: 16, morph: 'lens', action: 'scan', mouth: 'flat', size: 58, say: 'Scanning…', sayDur: 1.6 });
      },
      () => {
        nib.hopTo(document.getElementById('cap-q2'), { alignX: 0.94, offsetY: 16, morph: 'bang', action: 'flag', mouth: 'o', size: 58, say: 'Conflict!', sayDur: 2.0 });
      },
      () => {
        nib.hopTo(document.getElementById('cap-out-sheet'), { alignX: 0.85, offsetY: 0, morph: 'tick', action: 'verify', mouth: 'grin', size: 60, flip: true, say: 'Verified', sayDur: 1.9 });
      },
    ],

    clusters: [
      () => {
        nib.hopTo(document.getElementById('cl-1'), { alignX: 0.92, offsetY: 6, morph: 'lens', action: 'index', size: 58 });
      },
      () => {
        nib.hopTo(document.getElementById('cl-2'), { alignX: 0.92, offsetY: 6, morph: 'bars', action: 'rank', mouth: 'grin', size: 62, flip: true, say: 'Top match!', sayDur: 2.1 });
      },
      () => {
        nib.hopTo(document.getElementById('cl-3'), { alignX: 0.92, offsetY: 6, morph: 'lens', action: 'index', size: 58 });
      },
    ],

    draft: [
      () => {
        nib.hopTo(document.getElementById('draft-before'), { alignX: 0.84, offsetY: 0, morph: 'page', action: 'read', mouth: 'flat', size: 60, say: 'Raw dump', sayDur: 1.7 });
      },
      () => {
        nib.hopTo(document.getElementById('draft-after'), { alignX: 0.84, offsetY: 0, morph: 'pen', action: 'pen', mouth: 'grin', size: 62, flip: true, say: 'Cited!', sayDur: 2.0 });
      },
    ],

    local: [
      () => {
        nib.hopTo(document.getElementById('priv-tile-1'), { alignX: 0.8, offsetY: 0, morph: 'shield', action: 'protect', mouth: 'smile', size: 64, say: 'Local-first', sayDur: 2.1 });
      },
      () => {
        nib.hopTo(document.getElementById('priv-tile-3'), { alignX: 0.8, offsetY: 0, morph: 'page', action: 'export', mouth: 'smile', size: 60, say: 'Plain .md', sayDur: 1.8 });
      },
    ],

    faq: [
      () => {
        nib.hopTo(document.getElementById('faq-anchor'), { alignX: 0.9, offsetY: 16, morph: 'default', action: 'read', mouth: 'flat', size: 60, say: 'Ask anything', sayDur: 1.9 });
      },
      () => {
        nib.hopTo(document.getElementById('faq-anchor'), { alignX: 0.1, offsetY: 16, morph: 'default', action: 'read', mouth: 'smile', size: 60, say: '' });
      },
    ],

    closing: [
      () => {
        nib.hopTo(document.getElementById('closing-cta'), { alignX: 0.5, offsetY: 0, morph: 'default', action: 'ready', mouth: 'grin', size: 84, flip: true, say: 'Ready to write!', sayDur: 3.0 });
      },
      () => {
        nib.triggerReaction('tip');
      },
    ],
  };

  const sections = Array.from(document.querySelectorAll('section[data-section]'));
  const navLinks = Array.from(document.querySelectorAll('.nav-links a'));
  let activeSection = null;
  let stepIndex = 0;
  let reelTimer = null;
  let settleTimer = null;

  function runSectionReel(name) {
    if (reelTimer) clearInterval(reelTimer);
    activeSection = name;
    stepIndex = 0;
    nib.setSection(name);
    navLinks.forEach((a) => a.classList.toggle('is-active', a.getAttribute('href') === `#${name}`));

    const steps = SHOWREELS[name] || [];
    if (!steps.length) return;
    steps[0]();
    reelTimer = setInterval(() => {
      stepIndex = (stepIndex + 1) % steps.length;
      steps[stepIndex]();
    }, 2500);
  }

  function detectActiveSection() {
    const triggerY = window.scrollY + window.innerHeight * 0.58;
    let match = sections[0];
    for (const sec of sections) {
      if (sec.offsetTop <= triggerY) match = sec;
    }
    const name = match ? match.getAttribute('data-section') : 'hero';
    if (name !== activeSection) runSectionReel(name);
  }

  window.addEventListener(
    'scroll',
    () => {
      clearTimeout(settleTimer);
      settleTimer = setTimeout(detectActiveSection, 120);
    },
    { passive: true }
  );

  detectActiveSection();
})();
