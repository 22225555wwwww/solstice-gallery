/**
 * THE BACKROOMS // OPTICAL CINEMA EXPLORATION HORROR ENGINE (V3 HARD-MODE & TGA AUDIO)
 * Features:
 * - Dual-Spectrum Optical Cursor (White Light / 365nm UV via Right-Click or F key)
 * - TGA-Grade Wwise-Style 3D HRTF Spatial Audio + CoreAudio Sampled Scores
 * - 5 World-Class Cross-Level Puzzles (Zero Hand-Holding Spoilers):
 *   1. Level 0: Non-Euclidean Manila Phase Resonance + 44Hz Fluorescent Voltage-Dip No-Clip Window
 *   2. Level 1: 3D HRTF Binaural Smiler Patrol Localization + 365nm UV Forensic Sector Cipher
 *   3. Level 2: True 3x3 Coupled Hydraulic Pressure Matrix (Target 30–40 bar all three) + Burst Hazard
 *   4. Level 4: Cross-Level Dynamic Cipher Terminal (4709) + Real Line-of-Sight Vanishing Door
 *   5. The End: 3-Knock Binaural Acoustic Escape + Level 37: 4-Notch Acoustic & Standing-Wave Phase Lock
 * - Non-Lethal Psychological Soft Scares (3D circling whispers + micro chromatic jolt)
 * - 60-Second Unlockable Cryptic M.E.G. Shortwave Radio Hint (inside Topology Map modal)
 */
(function (global) {
  'use strict';

  const { SCARES, SCENES, TERMINAL_FILES, RADIO_HINTS, ARCHIVE_NOTES, MAP_NODES, MAP_EDGES } = global.BackroomsWorld;
  const Audio = global.BackroomsAudio;
  const STORAGE_KEY = 'backrooms_cinema_v3_state';

  const L2_INIT = { a: 70, b: 55, c: 80 };
  const L2_MATRIX = {
    valve_a: { a: -20, b: -10, c: +5 },
    valve_b: { a: +5, b: -20, c: -10 },
    valve_c: { a: -10, b: +5, c: -20 },
  };

  const SKY_FREQS = [
    [311.13, 349.23, 369.99, 392.0], // Target idx 1 = F4 (349.23 Hz)
    [415.3, 466.16, 440.0, 493.88],  // Target idx 2 = A4 (440.00 Hz)
    [493.88, 554.37, 587.33, 523.25], // Target idx 3 = C5 (523.25 Hz)
  ];
  const SKY_TARGETS = [1, 2, 3];
  const ROMAN_NOTCHES = ['I', 'II', 'III', 'IV'];

  /* ========================================================================
     1. Persistent Game State
     ======================================================================== */
  function freshState() {
    return {
      scene: 'entry_atrium',
      elapsedSec: 0,
      deaths: 0,
      scaresTriggered: 0,
      deathsByZone: {},
      maliciousTrapsHit: [],
      visitedZones: ['frontrooms'],
      visitedScenes: ['entry_atrium'],
      notesUnlocked: [],

      // Inventory & Dual-Spectrum Optics
      almondWater: 0,
      hasFlashlight: false,
      uvMode: false,
      hasKey37: false,
      readManilaManual: false,
      readHubDoc: false,

      // Level 0 Non-Euclidean State
      l0BlisterTaps: 0,
      l0DeadendVisitedAfterTap: false,
      l0ManilaUnlocked: false,
      l0RoomNumber: 1,

      // Level 1 UV, Patrols & Hub Ritual
      l1CrateTaken: false,
      l1CursedBoxClicks: 0,
      l1SawUVPillar: false,
      l1PatrolsSurvived: 0,
      hubSeq: 0, // 0=doubleback, 1=L, 2=R, 3=L, 4=R, 5=B, 6=A -> HUB

      // Level 2 Coupled Pressure Matrix
      l2Temp: 37.8,
      l2Pressures: { a: L2_INIT.a, b: L2_INIT.b, c: L2_INIT.c },
      l2Solved: false,

      // Level 4 & The End
      l4SawUVWindow: false,
      endVisited: false,
      endDeceptionCleared: false,
      endSawThrough: false,
      endKnocksHeard: 0,
      endDoorOpen: false,

      // Level 37 4-Notch Acoustic Resonance
      l37Notches: [0, 3, 1],
      endingReached: null,

      // 60-Second Encrypted Shortwave Radio Hint
      zoneStuckSec: 0,
      lastRadioZone: 'frontrooms',
      radioHintsUsed: 0,
    };
  }

  let state = loadState();
  let active = false;
  let isTransitioning = false;
  let isScarePlaying = false;
  let pendingRespawnScene = null;
  let activeTermFile = TERMINAL_FILES[0].id;

  // Optical Cursor & Physics State
  const mouse = { x: global.innerWidth * 0.5, y: global.innerHeight * 0.5, vx: 0, vy: 0, speed: 0, lastMoveAt: 0 };
  const beam = { x: global.innerWidth * 0.5, y: global.innerHeight * 0.5, r: 210, targetR: 210 };
  const parallax = { x: 0, y: 0 };
  let hoveredHotspot = null;
  let holdRAF = null;
  let holdTarget = null;
  let holdOrigin = null;
  let holdStart = 0;
  let softLandscape = false;

  // Real-Time Environmental Director States
  let l0VoltageDip = false;
  let l0DipCountdown = 5.5;
  let l0HoldStartedDuringDip = false;

  let l1Blackout = false;
  let l1BlackoutCountdown = 13;
  let l1BlackoutElapsed = 0;
  let l1PatrolSide = -1; // -1 left ear, +1 right ear
  let l1PatrolStepsFired = 0;
  let l1PatrolExposeSec = 0;
  let l1EyeStareSec = 0;
  let l1FastMoveSec = 0;

  let l2DarkStareSec = 0;

  let l4LookAwaySec = 0;
  let l4LeftDoorVanished = false;

  let endStillSec = 0;
  let lastSoftScareAt = 0;
  let idleInHorrorSec = 0;
  let subtitleTimer = null;
  let sceneTickId = null;
  let sessionTickId = null;

  // Pre-decoded Image Cache & Zero-Reflow GPU Layout Cache
  const decodedCache = new Map();
  const dustParticles = [];
  const layoutCache = {
    stageW: 1280,
    stageH: 800,
    parLeft: 0,
    parTop: 0,
    parW: 1280,
    parH: 800,
    hsOffX: 0,
    hsOffY: 0,
    hsImgW: 1280,
    hsImgH: 720,
    spotR: 220,
    isTouch: false,
    dustScale: 1,
    hotspots: [],
  };
  let renderDirty = true;
  let lastCursorLabel = '';
  let preloadTimer = null;

  /* ========================================================================
     2. DOM Bindings
     ======================================================================== */
  const $ = (id) => document.getElementById(id);
  const dom = {
    body: document.body,
    appShell: $('app-shell'),
    favicon: $('dynamic-favicon'),
    introCurtain: $('intro-curtain'),
    introFoot: $('intro-foot'),
    btnEnterLandscape: $('btn-enter-landscape'),
    btnEnter: $('btn-enter-gallery'),
    btnResume: $('btn-resume-gallery'),

    stage: $('cinema-stage'),
    parallax: $('scene-parallax'),
    imgBase: $('img-base'),
    litMaskWrap: $('lit-mask-wrap'),
    litMaskInner: $('lit-mask-inner'),
    imgLit: $('img-lit'),
    svgReveal: $('svg-reveal-layer'),
    svgUV: $('svg-uv-layer'),
    svgAmbient: $('svg-ambient-layer'),
    hotspotField: $('hotspot-field'),
    dustCanvas: $('fx-dust-canvas'),

    atmoFlicker: $('atmo-flicker'),
    atmoHeat: $('atmo-heat'),
    atmoRain: $('atmo-rain'),
    atmoPatrolEdge: $('atmo-patrol-edge'),

    cursor: $('optical-cursor'),
    ocProgress: $('oc-progress'),
    ocLabel: $('oc-label'),

    edgeDot: $('edge-dot'),
    edgeTitle: $('edge-title'),
    edgeMeta: $('edge-meta'),
    btnOrientToggle: $('btn-orient-toggle'),
    orientToggleLabel: $('orient-toggle-label'),
    btnUVToggle: $('btn-uv-toggle'),
    uvToggleLabel: $('uv-toggle-label'),
    btnAlmondQuick: $('btn-almond-quick'),
    almondQuickLabel: $('almond-quick-label'),
    btnMap: $('btn-map'),
    btnAudio: $('btn-audio'),
    svgVolOn: $('svg-vol-on'),
    svgVolOff: $('svg-vol-off'),
    btnBack: $('btn-back-step'),
    backLabel: $('back-step-label'),
    statusPill: $('edge-status-pill'),
    statusPillText: $('status-pill-text'),

    subtitleBar: $('subtitle-bar'),
    subtitleText: $('subtitle-text'),

    scareOverlay: $('scare-overlay'),
    scareImg: $('scare-img'),
    scareFlash: $('scare-flash'),

    deathScreen: $('death-screen'),
    deathTag: $('death-tag'),
    deathTitle: $('death-title'),
    deathDesc: $('death-desc'),
    deathStats: $('death-stats'),
    btnRespawn: $('btn-respawn'),

    transitionVeil: $('transition-veil'),
    transitionCode: $('transition-code'),

    modalTerminal: $('modal-terminal'),
    termFiles: $('term-files'),
    termView: $('term-view'),
    termForm: $('term-form'),
    termInput: $('term-input'),

    modalFakeEnd: $('modal-fake-end'),
    btnFakeBelieve: $('btn-fake-believe'),
    btnFakeDoubt: $('btn-fake-doubt'),

    modalMap: $('modal-map'),
    svgTopologyMap: $('svg-topology-map'),
    mapInventory: $('map-inventory'),
    mapNotes: $('map-notes'),
    radioStatusText: $('radio-status-text'),
    btnRadioHint: $('btn-radio-hint'),
    radioBarFill: $('radio-bar-fill'),
    radioOutput: $('radio-output'),
    btnResetAll: $('btn-reset-all'),

    modalEnding: $('modal-ending'),
    endRank: $('end-rank'),
    endTitle: $('end-title'),
    endSub: $('end-sub'),
    endNarrative: $('end-narrative'),
    endStats: $('end-stats'),
    svgEndingMap: $('svg-ending-map'),
    endBadges: $('end-badges'),
    endTraps: $('end-traps'),
    btnCopyDossier: $('btn-copy-dossier'),
    btnStayPool: $('btn-stay-pool'),
    btnReplayFull: $('btn-replay-full'),
  };

  /* ========================================================================
     3. Persistence, Helpers & Pre-Decoding
     ======================================================================== */
  function loadState() {
    try {
      const raw = global.localStorage.getItem(STORAGE_KEY);
      if (!raw) return freshState();
      const parsed = JSON.parse(raw);
      if (!parsed || !SCENES[parsed.scene]) return freshState();
      const merged = Object.assign(freshState(), parsed);
      if (!merged.l2Pressures || typeof merged.l2Pressures.a !== 'number') {
        merged.l2Pressures = { a: L2_INIT.a, b: L2_INIT.b, c: L2_INIT.c };
      }
      if (!Array.isArray(merged.l37Notches) || merged.l37Notches.length !== 3) {
        merged.l37Notches = [0, 3, 1];
      }
      return merged;
    } catch (_) {
      return freshState();
    }
  }

  function saveState() {
    try {
      global.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (_) {}
  }

  function resolveAsset(src) {
    if (!src) return '';
    const map = global.__BACKROOMS_ASSET_MAP;
    return map && map[src] ? map[src] : src;
  }

  function preloadImage(src) {
    if (!src || decodedCache.has(src)) return;
    const img = new Image();
    img.src = resolveAsset(src);
    decodedCache.set(src, img);
    if (typeof img.decode === 'function') {
      img.decode().catch(() => {});
    }
  }

  function preloadAllScares() {
    Object.values(SCARES).forEach((s) => s.frames.forEach(preloadImage));
  }

  function formatTime(sec) {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
  }

  function getL37LockedCount() {
    let c = 0;
    for (let i = 0; i < 3; i++) {
      if (state.l37Notches[i] === SKY_TARGETS[i]) c++;
    }
    return c;
  }

  function getL37CurrentFreqs() {
    return [
      SKY_FREQS[0][state.l37Notches[0]],
      SKY_FREQS[1][state.l37Notches[1]],
      SKY_FREQS[2][state.l37Notches[2]],
    ];
  }

  function resetZoneStuck() {
    state.zoneStuckSec = 0;
    dom.radioOutput.hidden = true;
    dom.radioOutput.textContent = '';
  }

  /* ========================================================================
     4. Dual-Spectrum UV Optical Mode & Psychological Soft Scares
     ======================================================================== */
  function syncUVVisuals() {
    const allowed = state.hasFlashlight && state.uvMode;
    dom.body.classList.toggle('is-uv-mode', allowed);
    const isTouch = global.matchMedia && global.matchMedia('(pointer: coarse)').matches;
    if (state.hasFlashlight) {
      dom.btnUVToggle.hidden = false;
      dom.uvToggleLabel.textContent = allowed
        ? isTouch
          ? '365nm UV · 开'
          : '365nm UV · 开启 [F]'
        : isTouch
        ? '白光 · 切换UV'
        : '白光 · 切换UV [F]';
    } else {
      dom.btnUVToggle.hidden = true;
    }
  }

  function toggleUVMode() {
    if (!state.hasFlashlight) return;
    state.uvMode = !state.uvMode;
    syncUVVisuals();
    Audio.setUVMode(state.uvMode);
    saveState();
    showSubtitle(
      state.uvMode ? '切换至 365nm 紫外光谱：可透视暗处隐蔽荧光勘探标记。' : '切换回标准白光探照光束。',
      'whisper',
      2400
    );
  }

  function triggerSoftScare(side, whisperMsg, force) {
    const now = performance.now();
    if (!force && now - lastSoftScareAt < 24000) return;
    lastSoftScareAt = now;
    Audio.playSoftScare(side != null ? side : Math.random() < 0.5 ? -1 : 1);
    dom.stage.classList.remove('is-soft-scare');
    void dom.stage.offsetWidth;
    dom.stage.classList.add('is-soft-scare');
    setTimeout(() => dom.stage.classList.remove('is-soft-scare'), 210);
    if (whisperMsg) {
      showSubtitle(whisperMsg, 'whisper', 4200);
    }
  }

  /* ========================================================================
     5. Fourth-Wall Browser Hijacking (Title, Dynamic SVG Favicon, URL Hash)
     ======================================================================== */
  function updateFourthWall(scene) {
    document.title = scene.tabTitle || scene.title;
    const colors = {
      gallery: { bg: '#f3efe6', dot: '#c24a2a' },
      yellow: { bg: '#1e1b10', dot: '#d9b656' },
      slate: { bg: '#11161a', dot: '#8fb4c8' },
      amber: { bg: '#1a110b', dot: '#e07c38' },
      office: { bg: '#121820', dot: '#66c8b2' },
      end: { bg: '#eef0f2', dot: '#1c7c61' },
      hub: { bg: '#0c0f13', dot: '#d4a158' },
      pool: { bg: '#ebf5f4', dot: '#16857f' },
      danger: { bg: '#190808', dot: '#e34938' },
    };
    const pal = colors[scene.faviconTone] || colors.gallery;
    const svg = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'><rect width='32' height='32' rx='6' fill='${pal.bg}'/><circle cx='16' cy='16' r='5' fill='${pal.dot}'/></svg>`;
    dom.favicon.href = 'data:image/svg+xml,' + encodeURIComponent(svg);
    dom.edgeDot.style.background = pal.dot;

    try {
      const slug = scene.zone === 'frontrooms' ? 'solstice/04' : `meg/${scene.zone}/${scene.id}`;
      global.history.replaceState(null, '', '#' + slug);
    } catch (_) {}
  }

  /* ========================================================================
     6. Viewport Shell, Software 90deg Landscape Transform & Sub-Pixel Alignment
     ======================================================================== */
  function isPortraitViewport() {
    return global.innerWidth < global.innerHeight;
  }

  function isSoftLandscapeActive() {
    return softLandscape && isPortraitViewport();
  }

  function getStageSize() {
    if (isSoftLandscapeActive()) {
      return { w: global.innerHeight, h: global.innerWidth };
    }
    return { w: global.innerWidth, h: global.innerHeight };
  }

  /** Converts screen client coordinates into stage-local coordinates (0.0px error in 90deg mode!) */
  function screenToStage(clientX, clientY) {
    if (isSoftLandscapeActive()) {
      return { x: clientY, y: global.innerWidth - clientX };
    }
    return { x: clientX, y: clientY };
  }

  function syncSpotSize() {
    const scene = SCENES[state.scene];
    const radiusScale = Math.max(0.54, Math.min(1, layoutCache.stageW / 860));
    const baseR =
      ((scene ? scene.beamRadius : 220) + (state.hasFlashlight && scene && scene.mode !== 'sanctuary' ? 48 : 0)) *
      radiusScale;
    const blackoutScale = l1Blackout ? (state.hasFlashlight ? 0.8 : 0.46) : 1;
    const spotR = Math.round(baseR * blackoutScale);
    layoutCache.spotR = spotR;
    beam.r = spotR;
    document.documentElement.style.setProperty('--spot-d', spotR * 2 + 'px');
    renderDirty = true;
  }

  function rebuildHotspotCache() {
    const scene = SCENES[state.scene];
    const nodes = dom.hotspotField.querySelectorAll('.hs-zone');
    layoutCache.hotspots = [];
    nodes.forEach((el) => {
      const hs = scene.hotspots.find((h) => h.id === el.dataset.id);
      if (!hs) return;
      layoutCache.hotspots.push({
        el,
        hs,
        baseCx: layoutCache.parLeft + layoutCache.hsOffX + (hs.x / 100) * layoutCache.hsImgW,
        baseCy: layoutCache.parTop + layoutCache.hsOffY + (hs.y / 100) * layoutCache.hsImgH,
        r: Math.max(46, hs.r),
        isNear: false,
        isLocked: false,
      });
    });
    renderDirty = true;
  }

  function syncStageLayout() {
    const portrait = isPortraitViewport();
    const rot = isSoftLandscapeActive();
    const { w, h } = getStageSize();
    layoutCache.stageW = w;
    layoutCache.stageH = h;
    layoutCache.isTouch = !!(global.matchMedia && global.matchMedia('(pointer: coarse)').matches) || w <= 900;

    document.documentElement.style.setProperty('--stage-w', w + 'px');
    document.documentElement.style.setProperty('--stage-h', h + 'px');

    dom.body.classList.toggle('is-soft-landscape', rot);
    // In portrait without 90deg software rotation, automatically use full-frame contain so 100% of hotspots stay clickable!
    dom.body.classList.toggle('is-fit-contain', portrait && !rot);
    if (layoutCache.isTouch || (portrait && !rot)) {
      parallax.x = 0;
      parallax.y = 0;
      dom.parallax.style.transform = '';
    }

    if (dom.btnOrientToggle) {
      dom.btnOrientToggle.hidden = !portrait;
      dom.orientToggleLabel.textContent = rot ? '切换竖屏' : '切换横屏';
    }
    if (dom.btnEnter) {
      dom.btnEnter.textContent = portrait ? '竖屏直接进入' : '进入展廊';
      dom.btnEnter.classList.toggle('intro-btn--ghost', portrait);
    }

    syncHotspotCoverRect();
    syncSpotSize();
    initDustParticles();
  }

  function syncHotspotCoverRect() {
    const W = dom.parallax.offsetWidth;
    const H = dom.parallax.offsetHeight;
    if (!W || !H) return;
    layoutCache.parW = W;
    layoutCache.parH = H;
    layoutCache.parLeft = dom.parallax.offsetLeft;
    layoutCache.parTop = dom.parallax.offsetTop;
    document.documentElement.style.setProperty('--par-w', W + 'px');
    document.documentElement.style.setProperty('--par-h', H + 'px');

    const aspect = 16 / 9;
    const isContain = dom.body.classList.contains('is-fit-contain');
    let imgW, imgH, offX, offY;
    if (isContain ? W / H > aspect : W / H < aspect) {
      imgH = H;
      imgW = H * aspect;
      offY = 0;
      offX = (W - imgW) / 2;
    } else {
      imgW = W;
      imgH = W / aspect;
      offX = 0;
      offY = (H - imgH) / 2;
    }
    layoutCache.hsOffX = offX;
    layoutCache.hsOffY = offY;
    layoutCache.hsImgW = imgW;
    layoutCache.hsImgH = imgH;

    dom.hotspotField.style.left = offX + 'px';
    dom.hotspotField.style.top = offY + 'px';
    dom.hotspotField.style.width = imgW + 'px';
    dom.hotspotField.style.height = imgH + 'px';

    const par = isContain ? 'xMidYMid meet' : 'xMidYMid slice';
    dom.svgReveal.setAttribute('preserveAspectRatio', par);
    dom.svgUV.setAttribute('preserveAspectRatio', par);
    dom.svgAmbient.setAttribute('preserveAspectRatio', par);
    rebuildHotspotCache();
  }

  /* ========================================================================
     7. A24 Ephemeral Subtitles & Archive Notes
     ======================================================================== */
  function showSubtitle(text, style, durationMs) {
    if (subtitleTimer) clearTimeout(subtitleTimer);
    dom.subtitleText.textContent = text;
    dom.subtitleBar.className = 'subtitle-bar is-visible' + (style ? ' is-' + style : '');
    subtitleTimer = setTimeout(() => {
      dom.subtitleBar.classList.remove('is-visible');
    }, durationMs || 4600);
  }

  function unlockNote(key) {
    if (!ARCHIVE_NOTES[key]) return;
    if (!state.notesUnlocked.includes(key)) {
      state.notesUnlocked.push(key);
      saveState();
    }
  }

  function updateAlmondButton() {
    if (state.almondWater > 0) {
      dom.btnAlmondQuick.hidden = false;
      dom.almondQuickLabel.textContent = `杏仁水 ×${state.almondWater}`;
    } else {
      dom.btnAlmondQuick.hidden = true;
    }
  }

  /* ========================================================================
     8. Volumetric Dust Motes + Optical Rim 60fps Canvas Loop
     ======================================================================== */
  function initDustParticles() {
    const w = layoutCache.stageW;
    const h = layoutCache.stageH;
    // Half-resolution canvas on phones/tablets = 4x fewer pixels pushed per frame!
    const scale = layoutCache.isTouch ? 0.5 : 1;
    layoutCache.dustScale = scale;
    const cw = Math.max(1, Math.round(w * scale));
    const ch = Math.max(1, Math.round(h * scale));
    dom.dustCanvas.width = cw;
    dom.dustCanvas.height = ch;
    dustParticles.length = 0;
    const count = layoutCache.isTouch ? 24 : 44;
    for (let i = 0; i < count; i++) {
      dustParticles.push({
        x: Math.random() * cw,
        y: Math.random() * ch,
        vx: (Math.random() - 0.5) * 0.25 * scale,
        vy: (-0.08 - Math.random() * 0.22) * scale,
        s: Math.max(1, Math.round((1.2 + Math.random() * 1.4) * scale)),
        phase: Math.random() * Math.PI * 2,
      });
    }
  }

  function startOpticalLoop() {
    const ctx = dom.dustCanvas.getContext('2d');
    let lastTs = performance.now();
    let lastDustTs = 0;
    let lastBx = -9999;
    let lastBy = -9999;
    let lastPx = -9999;
    let lastPy = -9999;
    let lastFlip = null;

    function frame(now) {
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;

      // Zero CPU/GPU burn while welcome curtain, scare, or modal is open!
      if (!active || isScarePlaying || dom.body.classList.contains('has-modal')) {
        requestAnimationFrame(frame);
        return;
      }

      const stageW = layoutCache.stageW;
      const stageH = layoutCache.stageH;
      const lerpFactor = 1 - Math.exp(-16 * dt);
      beam.x += (mouse.x - beam.x) * lerpFactor;
      beam.y += (mouse.y - beam.y) * lerpFactor;

      const disableParallax = layoutCache.isTouch || dom.body.classList.contains('is-fit-contain');
      if (disableParallax) {
        parallax.x = 0;
        parallax.y = 0;
      } else {
        const nx = mouse.x / Math.max(1, stageW) - 0.5;
        const ny = mouse.y / Math.max(1, stageH) - 0.5;
        const pLerp = 1 - Math.exp(-5 * dt);
        parallax.x += (-nx * 24 - parallax.x) * pLerp;
        parallax.y += (-ny * 14 - parallax.y) * pLerp;
      }

      const moved =
        renderDirty ||
        Math.abs(beam.x - lastBx) > 0.25 ||
        Math.abs(beam.y - lastBy) > 0.25 ||
        Math.abs(parallax.x - lastPx) > 0.08 ||
        Math.abs(parallax.y - lastPy) > 0.08;

      if (moved) {
        renderDirty = false;
        lastBx = beam.x;
        lastBy = beam.y;
        lastPx = parallax.x;
        lastPy = parallax.y;

        if (!disableParallax) {
          dom.parallax.style.transform = `translate3d(${parallax.x.toFixed(1)}px, ${parallax.y.toFixed(1)}px, 0)`;
        }

        // Pure GPU double-transform spotlight window (ZERO CPU mask re-rasterization, ZERO reflow!)
        const bx = beam.x - (layoutCache.parLeft + parallax.x);
        const by = beam.y - (layoutCache.parTop + parallax.y);
        const sx = bx - layoutCache.spotR;
        const sy = by - layoutCache.spotR;
        dom.litMaskWrap.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0)`;
        dom.litMaskInner.style.transform = `translate3d(${(-sx).toFixed(1)}px, ${(-sy).toFixed(1)}px, 0)`;

        dom.cursor.style.transform = `translate3d(${beam.x.toFixed(1)}px, ${beam.y.toFixed(1)}px, 0)`;
        const flip = beam.x > stageW * 0.72;
        if (flip !== lastFlip) {
          lastFlip = flip;
          dom.cursor.classList.toggle('is-flip-left', flip);
        }

        updateHotspotProximity();
      }

      if (state.scene === 'l2_valves') {
        animatePressureNeedles(now);
      }

      // Throttled 30fps lightweight integer-rect volumetric dust motes (ZERO radialGradient, ZERO arc!)
      if (now - lastDustTs >= 33) {
        lastDustTs = now;
        const cw = dom.dustCanvas.width;
        const ch = dom.dustCanvas.height;
        const sc = layoutCache.dustScale;
        ctx.clearRect(0, 0, cw, ch);

        const scene = SCENES[state.scene];
        const isSanctuary = scene && scene.mode === 'sanctuary';
        const isUV = state.hasFlashlight && state.uvMode;
        const dustRGB = isUV
          ? '184,154,255'
          : state.scene === 'level37' || state.scene === 'l37_steps'
          ? '185,250,244'
          : state.scene.startsWith('level2') || state.scene.startsWith('l2_')
          ? '255,198,146'
          : '248,240,214';

        const cbx = beam.x * sc;
        const cby = beam.y * sc;
        const maxR = layoutCache.spotR * 0.94 * sc;
        const maxR2 = maxR * maxR;
        const baseAlpha = isSanctuary && !isUV ? 0.34 : 0.62;

        for (let i = 0; i < dustParticles.length; i++) {
          const p = dustParticles[i];
          p.x += p.vx + Math.sin(now * 0.0007 + p.phase) * 0.12 * sc;
          p.y += p.vy;
          if (p.y < -4) {
            p.y = ch + 4;
            p.x = Math.random() * cw;
          }
          if (p.x < -4) p.x = cw + 4;
          else if (p.x > cw + 4) p.x = -4;

          const dx = p.x - cbx;
          const dy = p.y - cby;
          const d2 = dx * dx + dy * dy;
          if (d2 < maxR2) {
            const falloff = 1 - d2 / maxR2;
            ctx.fillStyle = `rgba(${dustRGB},${(falloff * baseAlpha).toFixed(2)})`;
            ctx.fillRect(p.x | 0, p.y | 0, p.s, p.s);
          }
        }
      }

      mouse.speed *= Math.exp(-10 * dt);
      requestAnimationFrame(frame);
    }

    requestAnimationFrame(frame);
  }

  function updateHotspotProximity() {
    const list = layoutCache.hotspots;
    let closest = null;
    let closestDist2 = Infinity;
    const px = parallax.x;
    const py = parallax.y;

    for (let i = 0; i < list.length; i++) {
      const item = list[i];
      const dx = beam.x - (item.baseCx + px);
      const dy = beam.y - (item.baseCy + py);
      const d2 = dx * dx + dy * dy;
      const r = item.r;
      const near = d2 < r * r * 4.41;
      const locked = d2 < r * r;

      if (near !== item.isNear) {
        item.isNear = near;
        item.el.classList.toggle('is-near', near);
      }
      if (locked !== item.isLocked) {
        item.isLocked = locked;
        item.el.classList.toggle('is-locked', locked);
      }

      if (locked && d2 < closestDist2) {
        closestDist2 = d2;
        closest = item;
      }
    }

    if (closest) {
      const hs = closest.hs;
      const scene = SCENES[state.scene];
      const changed = hoveredHotspot !== hs;
      hoveredHotspot = hs;
      if (changed) {
        dom.cursor.classList.add('is-focused');
        dom.cursor.classList.toggle('is-danger-focus', hs.kind === 'danger');
      }
      const label = getDynamicLabel(scene.id, hs);
      if (label !== lastCursorLabel) {
        lastCursorLabel = label;
        dom.ocLabel.textContent = label;
      }
      Audio.setProximityTension(1 - Math.sqrt(closestDist2) / 120, hs.kind === 'danger');

      if (state.hasFlashlight && state.uvMode) {
        if (scene.id === 'level1' && hs.id === 'pillar_chalk' && !state.l1SawUVPillar) {
          state.l1SawUVPillar = true;
          saveState();
        } else if (scene.id === 'level4' && hs.id === 'golden_window' && !state.l4SawUVWindow) {
          state.l4SawUVWindow = true;
          saveState();
        }
      }
    } else if (hoveredHotspot) {
      hoveredHotspot = null;
      lastCursorLabel = '';
      dom.cursor.classList.remove('is-focused', 'is-danger-focus');
      dom.ocLabel.textContent = '';
      Audio.setProximityTension(0, false);
    }
  }

  function getDynamicLabel(sceneId, hs) {
    if (sceneId === 'level0' && hs.id === 'dark_wall_noclip') {
      return l0VoltageDip ? '暗墙松动 · 按住切出' : '颜色下陷的暗墙';
    }
    if (sceneId === 'l0_deep' && hs.id === 'manila_door') {
      return state.l0ManilaUnlocked ? '干爽的素色静室门' : '素色门框';
    }
    if (sceneId === 'level2' && hs.id === 'l2_to_l4_door') {
      return state.l2Solved ? '推开维护门 → Level 4' : '高压蒸汽封锁中';
    }
    if (sceneId === 'l4_corridor' && hs.id === 'return_to_l2') {
      return l4LeftDoorVanished ? '门廊已融入墙面消失' : '左侧灰色维护门';
    }
    if (sceneId === 'hub_door37' && hs.id === 'unlock_door37') {
      return state.hasKey37 ? '按住拧开 037 号铁门' : '已锁 · 需 Level Key #37';
    }
    if (sceneId === 'the_end' && hs.id === 'end_escape_door') {
      return state.endDoorOpen ? '门闩已开 · 静默离开' : '紧闭的浅木暗门';
    }
    if (sceneId === 'level37' && hs.id.startsWith('sky_')) {
      const idx = Number(hs.id.split('_')[1]);
      const notch = state.l37Notches[idx];
      const locked = notch === SKY_TARGETS[idx];
      return `天窗 ${idx + 1} · 档位 ${ROMAN_NOTCHES[notch]}${locked ? '（共振锁定）' : ''}`;
    }
    if (sceneId === 'level37' && hs.id === 'enter_sanctuary_steps') {
      const n = getL37LockedCount();
      return n === 3 ? '步入白瓷圣殿拱门' : `共振未完成 (${n}/3)`;
    }
    if (sceneId === 'l1_fork' && hs.id === 'fork_center_doubleback') {
      return state.hubSeq === 0 ? '直廊穿门并折返' : `已折返 (${state.hubSeq - 1}/4)`;
    }
    return hs.label;
  }

  /* ========================================================================
     9. Precision Dynamic SVG Architectural & 365nm UV Forensic Layers
     ======================================================================== */
  function pressureToDeg(bar) {
    // 0 bar -> -120 deg, 35 bar -> -50 deg (center of green safe band), 100 bar -> +80 deg, 105+ -> red burst
    return -120 + (bar / 100) * 200;
  }

  function renderSceneSVGs(sceneId) {
    dom.svgReveal.innerHTML = '';
    dom.svgUV.innerHTML = '';
    dom.svgAmbient.innerHTML = '';

    // LEVEL 0: Carved charcoal tally ritual revealed ONLY inside optical beam on pillar!
    if (sceneId === 'level0') {
      dom.svgReveal.innerHTML = `
        <g transform="translate(446, 526)" opacity="0.88">
          <rect x="-78" y="-42" width="156" height="84" rx="3" fill="rgba(16,13,8,0.42)" stroke="rgba(225,204,142,0.22)" stroke-width="1"/>
          <text x="0" y="-20" text-anchor="middle" fill="#ded0a2" font-family="IBM Plex Mono, monospace" font-size="10.5" letter-spacing="2">NON-EUCLIDEAN</text>
          <text x="0" y="2" text-anchor="middle" fill="#f0e4bd" font-family="Noto Serif SC, serif" font-size="13.5" letter-spacing="1.5">潮壁敲两声</text>
          <text x="0" y="24" text-anchor="middle" fill="#f0e4bd" font-family="Noto Serif SC, serif" font-size="13.5" letter-spacing="1.5">探暗即退 · 素门现</text>
        </g>
      `;
    }

    // LEVEL 1: White light shows only scraped concrete [365nm] hint; 365nm UV reveals SECTOR 47 & HUB FRAGMENT II!
    if (sceneId === 'level1') {
      dom.svgReveal.innerHTML = `
        <g transform="translate(784, 344)" opacity="0.45">
          <text x="0" y="0" text-anchor="middle" fill="#a8b4b0" font-family="IBM Plex Mono, monospace" font-size="10" letter-spacing="3">[ UV · 365nm ]</text>
        </g>
      `;
      dom.svgUV.innerHTML = `
        <g transform="translate(784, 342)">
          <rect x="-124" y="-48" width="248" height="96" rx="4" fill="rgba(20, 8, 48, 0.56)" stroke="rgba(176, 134, 255, 0.72)" stroke-width="1.3" stroke-dasharray="5 4"/>
          <text x="0" y="-22" text-anchor="middle" fill="#b494ff" font-family="IBM Plex Mono, monospace" font-size="11.5" letter-spacing="2.8">M.E.G. UV FORENSICS</text>
          <text x="0" y="5" text-anchor="middle" fill="#7ef7ff" font-family="IBM Plex Mono, monospace" font-size="22" font-weight="500" letter-spacing="3.5">SECTOR 47</text>
          <text x="0" y="31" text-anchor="middle" fill="#e6d4ff" font-family="IBM Plex Mono, monospace" font-size="14" letter-spacing="2.4">HUB II/III : L → R → L → R</text>
        </g>
      `;
    }

    // LEVEL 1 CRATES: Faint UV claw warning on cursed cardboard box
    if (sceneId === 'l1_crates') {
      dom.svgUV.innerHTML = `
        <g transform="translate(1105, 445)">
          <text x="0" y="0" text-anchor="middle" fill="#d98aff" font-family="IBM Plex Mono, monospace" font-size="14" letter-spacing="3">DO NOT REACH TWICE</text>
        </g>
      `;
    }

    // LEVEL 1 TWIN DOORS A / B Stencils
    if (sceneId === 'l1_doors') {
      dom.svgReveal.innerHTML = `
        <g font-family="IBM Plex Mono, monospace" font-weight="500" fill="rgba(235, 232, 222, 0.78)">
          <rect x="582" y="395" width="52" height="52" fill="none" stroke="rgba(235,232,222,0.5)" stroke-width="1.5"/>
          <text x="608" y="431" text-anchor="middle" font-size="30">A</text>
          <rect x="966" y="395" width="52" height="52" fill="none" stroke="rgba(235,232,222,0.5)" stroke-width="1.5"/>
          <text x="992" y="431" text-anchor="middle" font-size="30">B</text>
        </g>
      `;
    }

    // LEVEL 2 VALVES MACRO: True Coupled 3x3 Hydraulic Gauges + Brass Coupling Plaques + Reset Bar
    if (sceneId === 'l2_valves') {
      const p = state.l2Pressures;
      const gauges = [
        { id: 'needle-a', key: 'a', label: 'A · 冷凝', plaque: 'A -20 | B -10 | C +5', cx: 420, cy: 325, val: p.a },
        { id: 'needle-b', key: 'b', label: 'B · 主干', plaque: 'A +5 | B -20 | C -10', cx: 800, cy: 325, val: p.b },
        { id: 'needle-c', key: 'c', label: 'C · 旁路', plaque: 'A -10 | B +5 | C -20', cx: 1180, cy: 325, val: p.c },
      ];

      const gaugeMarkup = gauges
        .map((g) => {
          const inGreen = g.val >= 30 && g.val <= 40;
          const isDanger = g.val >= 90;
          const deg = pressureToDeg(g.val);
          const textCol = inGreen ? '#7ef5ce' : isDanger ? '#ff8b78' : '#f2dbb8';
          return `
            <g transform="translate(${g.cx}, ${g.cy})">
              <!-- Outer dial track (-120° to +100°) -->
              <path d="M -42.4 24.5 A 49 49 0 1 1 48.3 8.5" fill="none" stroke="rgba(28,22,18,0.52)" stroke-width="4.5"/>
              <!-- EXACT 30-40 bar Green Safe Band (-60° to -40°) -->
              <path d="M -42.4 -24.5 A 49 49 0 0 1 -31.5 -37.5" fill="none" stroke="rgba(76,220,172,0.94)" stroke-width="6.5"/>
              <!-- Overpressure Red Burst Zone (90-110 bar: +60° to +100°) -->
              <path d="M 42.4 -24.5 A 49 49 0 0 1 48.3 8.5" fill="none" stroke="rgba(226,70,54,0.88)" stroke-width="5.5"/>
              <!-- Animated Needle -->
              <g id="${g.id}" transform="rotate(${deg.toFixed(1)})">
                <line x1="0" y1="10" x2="0" y2="-43" stroke="${inGreen ? '#3ad6a3' : isDanger ? '#ff4f3d' : '#d6533c'}" stroke-width="3.2" stroke-linecap="round"/>
              </g>
              <circle cx="0" cy="0" r="6" fill="#231c17" stroke="#b8986c" stroke-width="1.5"/>
              <!-- Live Bar Telemetry Pill -->
              <rect x="-46" y="72" width="92" height="24" rx="4" fill="rgba(14,11,9,0.78)" stroke="${inGreen ? 'rgba(110,240,196,0.65)' : 'rgba(220,185,135,0.28)'}" stroke-width="1"/>
              <text x="0" y="88" text-anchor="middle" fill="${textCol}" font-family="IBM Plex Mono, monospace" font-size="13.5" font-weight="500">${g.val} BAR</text>
              <!-- Etched Brass Coupling Plaque -->
              <rect x="-94" y="104" width="188" height="38" rx="3" fill="rgba(20,15,11,0.76)" stroke="rgba(186,144,92,0.34)" stroke-width="1"/>
              <text x="0" y="119" text-anchor="middle" fill="#e5cca2" font-family="IBM Plex Mono, monospace" font-size="11.5" letter-spacing="1.2">${g.label}</text>
              <text x="0" y="135" text-anchor="middle" fill="#a89376" font-family="IBM Plex Mono, monospace" font-size="10.5">${g.plaque}</text>
            </g>`;
        })
        .join('');

      dom.svgAmbient.innerHTML = `
        <g transform="translate(800, 170)">
          <rect x="-188" y="-18" width="376" height="34" rx="4" fill="rgba(14,11,9,0.78)" stroke="rgba(110,230,190,0.36)" stroke-width="1"/>
          <text x="0" y="4" text-anchor="middle" fill="#c7f5e5" font-family="IBM Plex Mono, monospace" font-size="12.5" letter-spacing="2">SAFE BAND: 30–40 BAR (A·B·C) · BURST ≥105</text>
        </g>
        ${gaugeMarkup}
        <g transform="translate(800, 774)">
          <rect x="-92" y="-17" width="184" height="34" rx="17" fill="rgba(18,14,11,0.8)" stroke="rgba(220,174,118,0.45)" stroke-width="1.2"/>
          <text x="0" y="5" text-anchor="middle" fill="#eed6b4" font-family="IBM Plex Mono, monospace" font-size="12" letter-spacing="1.8">RESET MANIFOLD (70/55/80)</text>
        </g>
      `;

      dom.svgUV.innerHTML = `
        <g transform="translate(800, 224)">
          <text x="0" y="0" text-anchor="middle" fill="#a8f7ff" font-family="IBM Plex Mono, monospace" font-size="13" letter-spacing="2.2">UV NOTE // LINEAR COUPLED MATRIX — BALANCE ALL THREE TO 35</text>
        </g>
      `;
    }

    // LEVEL 4: 365nm UV Survey Tag beside Golden Window (corroborates BAY 09 without clicking!)
    if (sceneId === 'level4') {
      dom.svgUV.innerHTML = `
        <g transform="translate(872, 268)">
          <rect x="-112" y="-26" width="224" height="52" rx="4" fill="rgba(18, 8, 42, 0.62)" stroke="rgba(176, 134, 255, 0.72)" stroke-width="1.2" stroke-dasharray="4 4"/>
          <text x="0" y="-4" text-anchor="middle" fill="#ff96b2" font-family="IBM Plex Mono, monospace" font-size="11" letter-spacing="2.4">ENTITY 2 // DO NOT TOUCH</text>
          <text x="0" y="16" text-anchor="middle" fill="#82f7ff" font-family="IBM Plex Mono, monospace" font-size="16" font-weight="500" letter-spacing="3.5">WINDOW BAY 09</text>
        </g>
      `;
    }

    // LEVEL 4 CORRIDOR: Neon EXIT + Real Line-of-Sight Vanished Concrete Seal when looked away too long!
    if (sceneId === 'l4_corridor') {
      const vanishMask = l4LeftDoorVanished
        ? `
          <g>
            <rect x="224" y="275" width="195" height="430" rx="2" fill="rgba(54, 58, 62, 0.94)" stroke="rgba(110,116,120,0.35)" stroke-width="1"/>
            <text x="321" y="492" text-anchor="middle" fill="rgba(175,182,188,0.45)" font-family="IBM Plex Mono, monospace" font-size="12" letter-spacing="3">SEALED // LOST SIGHT</text>
          </g>
        `
        : '';
      dom.svgAmbient.innerHTML = `
        ${vanishMask}
        <g transform="translate(1272, 286)">
          <rect x="-52" y="-19" width="104" height="36" rx="3" fill="rgba(10,16,20,0.78)" stroke="rgba(130,245,240,0.82)" stroke-width="1.4"/>
          <text x="0" y="6" text-anchor="middle" fill="#aefcf8" font-family="IBM Plex Mono, monospace" font-size="18" font-weight="500" letter-spacing="6">EXIT</text>
        </g>
      `;
    }

    // THE END: Crisp Museum Metal "THE END" Sign + UV Right-Ear 3-Knock Cue
    if (sceneId === 'the_end') {
      dom.svgAmbient.innerHTML = `
        <g transform="translate(800, 96)">
          <rect x="-94" y="-22" width="188" height="44" fill="rgba(246,248,249,0.86)" stroke="rgba(22,26,29,0.28)" stroke-width="1"/>
          <text x="0" y="7" text-anchor="middle" fill="#161a1d" font-family="Cormorant Garamond, serif" font-size="22" letter-spacing="8">THE END</text>
        </g>
      `;
      dom.svgUV.innerHTML = `
        <g transform="translate(1348, 358)">
          <text x="0" y="0" text-anchor="middle" fill="#9cf7ff" font-family="IBM Plex Mono, monospace" font-size="12" letter-spacing="2.5">STILLNESS · ×3 KNOCKS</text>
        </g>
      `;
    }

    // HUB DOOR 37 MACRO
    if (sceneId === 'hub_door37') {
      dom.svgReveal.innerHTML = `
        <g transform="translate(866, 352)">
          <circle cx="0" cy="0" r="76" fill="none" stroke="rgba(110,240,226,0.45)" stroke-width="1" stroke-dasharray="3 6"/>
          <text x="0" y="-88" text-anchor="middle" fill="#a8fff5" font-family="IBM Plex Mono, monospace" font-size="13" letter-spacing="5">VAULT // 037</text>
        </g>
      `;
    }

    // LEVEL 37 POOLROOMS: Live 4-Notch Acoustic & Standing-Wave Phase Visualizer!
    if (sceneId === 'level37') {
      const cols = [336, 800, 1256];
      const rings = cols
        .map((cx, idx) => {
          const notch = state.l37Notches[idx];
          const locked = notch === SKY_TARGETS[idx];
          if (locked) {
            // Perfect serene golden-white concentric standing waves + luminous shaft
            return `
              <g transform="translate(${cx}, 765)" opacity="0.82">
                <ellipse cx="0" cy="0" rx="108" ry="25" fill="none" stroke="#fff6d4" stroke-width="1.8"/>
                <ellipse cx="0" cy="0" rx="180" ry="42" fill="none" stroke="#c8fff5" stroke-width="1.3"/>
                <ellipse cx="0" cy="0" rx="284" ry="66" fill="none" stroke="rgba(255,244,196,0.72)" stroke-width="1.1"/>
              </g>
              <polygon points="${cx - 72},0 ${cx + 72},0 ${cx + 152},900 ${cx - 152},900" fill="url(#poolBeamGold)" opacity="0.30"/>
              <text x="${cx}" y="220" text-anchor="middle" fill="#fff7d6" font-family="IBM Plex Mono, monospace" font-size="11.5" letter-spacing="2.8" opacity="0.88">${ROMAN_NOTCHES[notch]} · LOCKED</text>
            `;
          }
          // Out-of-phase jagged/offset dashed cyan ripples showing acoustic beating visually!
          const shift = (notch - SKY_TARGETS[idx]) * 14;
          return `
            <g transform="translate(${cx}, 765)" opacity="0.58">
              <ellipse cx="${shift}" cy="0" rx="96" ry="22" fill="none" stroke="#85d6dd" stroke-width="1.2" stroke-dasharray="10 9"/>
              <ellipse cx="${-shift * 0.7}" cy="4" rx="164" ry="38" fill="none" stroke="rgba(145,214,225,0.65)" stroke-width="1" stroke-dasharray="5 12"/>
            </g>
            <text x="${cx}" y="220" text-anchor="middle" fill="#d8f2f4" font-family="IBM Plex Mono, monospace" font-size="11" letter-spacing="2.4" opacity="0.72">${ROMAN_NOTCHES[notch]} · DETUNED</text>
          `;
        })
        .join('');

      dom.svgAmbient.innerHTML = `
        <defs>
          <linearGradient id="poolBeamGold" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#fff8d6" stop-opacity="0.9"/>
            <stop offset="60%" stop-color="#aef7ef" stop-opacity="0.3"/>
            <stop offset="100%" stop-color="#ffffff" stop-opacity="0"/>
          </linearGradient>
        </defs>
        ${rings}
      `;
    }
  }

  function animatePressureNeedles(now) {
    const map = [
      { id: 'needle-a', val: state.l2Pressures.a, seed: 1.1 },
      { id: 'needle-b', val: state.l2Pressures.b, seed: 2.7 },
      { id: 'needle-c', val: state.l2Pressures.c, seed: 4.3 },
    ];
    map.forEach((m) => {
      const el = $(m.id);
      if (!el) return;
      const inGreen = m.val >= 30 && m.val <= 40;
      const baseAngle = pressureToDeg(m.val);
      const jitter = inGreen
        ? Math.sin(now * 0.004 + m.seed) * 0.9
        : Math.sin(now * 0.045 + m.seed) * (m.val >= 85 ? 5.2 : 2.8) + Math.cos(now * 0.09) * 1.6;
      el.setAttribute('transform', `rotate(${(baseAngle + jitter).toFixed(1)})`);
    });
  }

  /* ========================================================================
     10. Dynamic SVG Backrooms Topology & Death Star Map
     ======================================================================== */
  function renderTopologySVG(svgEl) {
    const lines = MAP_EDGES.map(([aId, bId]) => {
      const a = MAP_NODES.find((n) => n.id === aId);
      const b = MAP_NODES.find((n) => n.id === bId);
      const visited = state.visitedZones.includes(aId) && state.visitedZones.includes(bId);
      return `<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" stroke="${
        visited ? '#5ecab8' : '#2a333b'
      }" stroke-width="${visited ? 2 : 1.2}" stroke-dasharray="${visited ? '' : '4 5'}"/>`;
    }).join('');

    const curZone = SCENES[state.scene].zone;
    const nodes = MAP_NODES.map((n) => {
      const visited = state.visitedZones.includes(n.id);
      const isCur = curZone === n.id;
      const dCount = state.deathsByZone[n.id] || 0;
      const fill = isCur ? '#f3d177' : visited ? '#14292b' : '#0f1317';
      const stroke = isCur ? '#fff4d2' : visited ? '#5ecab8' : '#39434d';
      return `
        <g transform="translate(${n.x}, ${n.y})">
          ${isCur ? '<circle r="20" fill="none" stroke="rgba(243,209,119,0.45)" stroke-width="1.2"/>' : ''}
          <circle r="13" fill="${fill}" stroke="${stroke}" stroke-width="1.6"/>
          <text y="29" text-anchor="middle" fill="${visited || isCur ? '#eef2f0' : '#65707a'}" font-family="Noto Sans SC, sans-serif" font-size="11.5">${n.label}</text>
          <text y="43" text-anchor="middle" fill="#6d7882" font-family="IBM Plex Mono, monospace" font-size="9">${n.sub}</text>
          ${
            dCount > 0
              ? `<g transform="translate(13, -13)">
                   <circle r="8.5" fill="#b8382c"/>
                   <text y="3.2" text-anchor="middle" fill="#fff" font-family="IBM Plex Mono, monospace" font-size="9.5">×${dCount}</text>
                 </g>`
              : ''
          }
        </g>
      `;
    }).join('');

    svgEl.innerHTML = lines + nodes;
  }

  /* ========================================================================
     11. Scene Loader & Per-Second Horror Director Loop
     ======================================================================== */
  function goToScene(sceneId, opts) {
    const o = opts || {};
    const target = SCENES[sceneId];
    if (!target || isTransitioning) return;
    isTransitioning = true;
    cancelHold();

    const prevSceneId = state.scene;
    const prevZone = SCENES[prevSceneId] ? SCENES[prevSceneId].zone : null;

    if (o.noclip) {
      Audio.playNoClipBreak();
      dom.transitionVeil.classList.add('is-shear');
    } else if (!o.silent) {
      Audio.playStep();
      dom.transitionVeil.classList.remove('is-shear');
    }

    dom.transitionCode.textContent = o.code || (o.noclip ? 'NO-CLIP BREACH // SPATIAL SHIFT' : '');
    dom.transitionVeil.classList.add('is-active');

    setTimeout(() => {
      state.scene = sceneId;
      if (!state.visitedZones.includes(target.zone)) state.visitedZones.push(target.zone);
      if (!state.visitedScenes.includes(sceneId)) state.visitedScenes.push(sceneId);

      // Reset zone stuck timer whenever entering a genuinely different zone
      if (target.zone !== prevZone) {
        state.lastRadioZone = target.zone;
        resetZoneStuck();
      }

      // Reset per-room volatile states
      l0VoltageDip = false;
      l0DipCountdown = 5.5;
      l0HoldStartedDuringDip = false;
      dom.body.classList.remove('is-l0-dip');

      l1Blackout = false;
      l1BlackoutCountdown = 13;
      l1BlackoutElapsed = 0;
      l1PatrolStepsFired = 0;
      l1PatrolExposeSec = 0;
      l1EyeStareSec = 0;
      l1FastMoveSec = 0;
      dom.atmoPatrolEdge.className = 'atmo-patrol-edge';

      l2DarkStareSec = 0;

      l4LookAwaySec = 0;
      l4LeftDoorVanished = false;

      endStillSec = 0;
      idleInHorrorSec = 0;

      // Level 0 Non-Euclidean Manila Stabilization Check: returning from deadend after tapping blistered wall twice!
      if (prevSceneId === 'l0_deadend' && sceneId === 'l0_deep' && state.l0DeadendVisitedAfterTap && !state.l0ManilaUnlocked) {
        state.l0ManilaUnlocked = true;
        resetZoneStuck();
      }

      renderScene();
      Audio.setLevel(sceneId);
      if (sceneId === 'level37' || sceneId === 'l37_steps') {
        Audio.setPoolHarmony(getL37LockedCount());
      }
      saveState();

      setTimeout(() => {
        dom.transitionVeil.classList.remove('is-active', 'is-shear');
        isTransitioning = false;
        onSceneArrived(sceneId, prevSceneId);
      }, o.noclip ? 380 : 220);
    }, o.noclip ? 620 : 260);
  }

  function renderScene() {
    const scene = SCENES[state.scene];
    dom.body.dataset.mode = l1Blackout ? 'blackout' : scene.mode;
    dom.body.dataset.level = scene.id;

    dom.imgBase.src = resolveAsset(scene.image);
    dom.imgLit.src = resolveAsset(scene.revealImage || scene.image);
    // Defer adjacent-room preloading so current scene's primary image gets 100% network priority!
    if (preloadTimer) clearTimeout(preloadTimer);
    if (active && scene.preload && scene.preload.length) {
      preloadTimer = setTimeout(() => {
        (scene.preload || []).forEach(preloadImage);
      }, 320);
    }

    dom.atmoFlicker.classList.toggle('is-on', !!scene.flicker);
    dom.atmoRain.classList.toggle('is-on', !!scene.rain);
    dom.atmoHeat.style.opacity =
      scene.zone === 'level2' && !state.l2Solved ? String(Math.max(0.15, (state.l2Temp - 35) / 15)) : '0';

    dom.edgeTitle.textContent = scene.title;
    if (scene.id === 'l0_deep') {
      dom.edgeMeta.textContent = state.l0ManilaUnlocked
        ? 'PHASE LOCKED · QUIET SHELTER'
        : `NON-EUCLIDEAN · SECTOR #${String(state.l0RoomNumber).padStart(3, '0')}`;
    } else {
      dom.edgeMeta.textContent = scene.meta;
    }

    updateFourthWall(scene);
    updateAlmondButton();
    syncUVVisuals();

    if (scene.backTo) {
      dom.btnBack.hidden = false;
      dom.backLabel.textContent = scene.backLabel || '退回上个镜头';
    } else {
      dom.btnBack.hidden = true;
    }

    dom.statusPill.hidden = true;
    dom.statusPill.classList.remove('is-danger');
    dom.cursor.classList.remove('is-stillness', 'is-shaking');

    renderSceneSVGs(scene.id);
    renderHotspots(scene);
    syncHotspotCoverRect();
    syncSpotSize();
    dom.stage.scrollLeft = 0;
    dom.stage.scrollTop = 0;
    startSceneDirector(scene.id);
  }

  function renderHotspots(scene) {
    hoveredHotspot = null;
    lastCursorLabel = '';
    dom.cursor.classList.remove('is-focused', 'is-danger-focus');
    dom.ocLabel.textContent = '';
    dom.hotspotField.innerHTML = '';
    scene.hotspots.forEach((hs) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'hs-zone' + (hs.kind === 'danger' ? ' is-danger' : '');
      btn.dataset.id = hs.id;
      btn.style.left = hs.x + '%';
      btn.style.top = hs.y + '%';
      btn.style.width = hs.r * 2 + 'px';
      btn.style.height = hs.r * 2 + 'px';
      btn.setAttribute('aria-label', hs.label);
      btn.innerHTML = '<span class="hs-zone__glint" aria-hidden="true"></span>';

      if (hs.holdMs) {
        let done = false;
        const beginHold = (stageX, stageY) => {
          done = false;
          holdOrigin = { x: stageX, y: stageY };

          // Pre-check Hub Door 37 key
          if (scene.id === 'hub_door37' && hs.id === 'unlock_door37' && !state.hasKey37) {
            Audio.playWarning();
            showSubtitle('重型铁门纹丝不动。黄铜锁孔上刻着 037——你尚未持有对应密钥。', 'warn', 4600);
            return;
          }

          // Level 0 Voltage-Dip No-Clip Physics Check
          if (scene.id === 'level0' && hs.id === 'dark_wall_noclip') {
            l0HoldStartedDuringDip = l0VoltageDip;
            if (!l0HoldStartedDuringDip) {
              startHold({ id: hs.id, holdMs: 380 }, () => {
                done = true;
                Audio.playWarning();
                triggerSoftScare(1, null, true);
                showSubtitle('暗墙坚硬如铁板弹回了你的手掌——头顶灯管正处于 60Hz 满载亮态。', 'warn', 4200);
              });
              return;
            }
          }

          startHold(hs, () => {
            done = true;
            onHotspotTrigger(scene.id, hs.id);
          });
        };

        const abort = () => {
          if (!done && holdTarget && holdTarget.id === hs.id) {
            cancelHold();
            showSubtitle('力道中断——光学环尚未彻底合拢。', 'whisper', 2600);
          }
        };

        // Native touch handlers (immune to QQ WebView PointerEvent cancel/menu quirks!)
        btn.addEventListener(
          'touchstart',
          (e) => {
            e.preventDefault();
            e.stopPropagation();
            Audio.resumeIfSuspended();
            const t = e.touches && e.touches[0];
            const pt = t ? screenToStage(t.clientX, t.clientY) : { x: mouse.x, y: mouse.y };
            mouse.x = pt.x;
            mouse.y = pt.y;
            beam.x = pt.x;
            beam.y = pt.y;
            beginHold(pt.x, pt.y);
          },
          { passive: false }
        );
        btn.addEventListener('touchend', abort);
        btn.addEventListener('touchcancel', cancelHold);

        // Mouse / pen handlers (skip touch so it never double-fires)
        btn.addEventListener('pointerdown', (e) => {
          if (e.pointerType === 'touch' || e.button === 2) return;
          e.preventDefault();
          const pt = screenToStage(e.clientX, e.clientY);
          beginHold(pt.x, pt.y);
        });
        btn.addEventListener('pointerup', (e) => {
          if (e.pointerType === 'touch') return;
          abort();
        });
        btn.addEventListener('pointerleave', (e) => {
          if (e.pointerType === 'touch') return;
          if (holdTarget && holdTarget.id === hs.id) cancelHold();
        });
        btn.addEventListener('pointercancel', (e) => {
          if (e.pointerType === 'touch') return;
          cancelHold();
        });
      } else {
        btn.addEventListener('click', () => onHotspotTrigger(scene.id, hs.id));
      }

      dom.hotspotField.appendChild(btn);
    });
  }

  function onSceneArrived(sceneId, prevSceneId) {
    // Pure atmospheric immersion — ZERO hand-holding puzzle spoilers!
    if (sceneId === 'entry') {
      showSubtitle('混凝土展廊安静得反常，空气里似乎有一缕极淡的潮湿气味。', 'whisper', 4200);
    } else if (sceneId === 'level0') {
      unlockNote('noclip');
      showSubtitle('潮湿发霉的黄色地毯与 60Hz 荧光嗡鸣瞬间封死了听觉。', null, 4600);
    } else if (sceneId === 'l0_deep' && prevSceneId === 'l0_deadend' && state.l0ManilaUnlocked) {
      Audio.playDoorUnlock();
      showSubtitle('退出暗角的刹那，嗡鸣撕开了一道极浅的寂静——右侧素色门框后透出了干爽的灯光。', 'whisper', 5200);
    } else if (sceneId === 'manila') {
      unlockNote('manila');
      showSubtitle('刺耳的 60Hz 嗡鸣骤然被隔绝在外。这里是素净干燥的「马尼拉房间」。', null, 4600);
    } else if (sceneId === 'level1') {
      unlockNote('level1');
      showSubtitle('潮湿阴冷的工业混凝土仓库，头顶吊灯的电流发出极不稳定的噼啪声。', null, 4600);
    } else if (sceneId === 'level2') {
      unlockNote('level2');
      showSubtitle('滚烫的蒸汽与机油味迎面扑来，整条狭长走廊在高压管路的低吼中微微震颤。', null, 4800);
    } else if (sceneId === 'level4') {
      unlockNote('level4');
      showSubtitle('窗外下着连绵不绝的冷雨。绝大多数外窗已被彻底涂黑，唯独正中那扇透着暖金色的微光。', null, 5000);
    } else if (sceneId === 'the_end') {
      state.endVisited = true;
      unlockNote('the_end');
      saveState();
      if (!state.endDeceptionCleared) {
        setTimeout(() => {
          if (state.scene === 'the_end' && !state.endDeceptionCleared) {
            openModal(dom.modalFakeEnd);
          }
        }, 1050);
      }
    } else if (sceneId === 'hub') {
      unlockNote('hub');
      showSubtitle('精确的步法将你带入了无尽的地下沥青中枢——「枢纽（The Hub）」。', null, 4800);
    } else if (sceneId === 'level37') {
      unlockNote('level37');
      showSubtitle('37 号单向铁门在身后无声合拢。温润的翡翠浅水没过脚踝——这片纯白穹顶里没有任何实体。', 'whisper', 5200);
    }
  }

  /* ========================================================================
     12. Per-Scene Real-Time Horror & Acoustic Director
     ======================================================================== */
  function startSceneDirector(sceneId) {
    if (sceneTickId) clearInterval(sceneTickId);

    sceneTickId = setInterval(() => {
      if (!active || isScarePlaying || isTransitioning || dom.body.classList.contains('has-modal')) return;

      // Subtle atmospheric non-lethal soft scare if lingering quietly in horror levels
      if (sceneId === 'level0' || sceneId === 'l0_deep' || sceneId === 'level1' || sceneId === 'level2') {
        idleInHorrorSec += 0.25;
        if (idleInHorrorSec === 24 && !l1Blackout) {
          triggerSoftScare(Math.random() < 0.5 ? -1 : 1, null);
        }
      }

      // 1) LEVEL 0: Periodic 44Hz Fluorescent Voltage Dip Window!
      if (sceneId === 'level0') {
        l0DipCountdown -= 0.25;
        if (l0DipCountdown <= 0) {
          l0VoltageDip = !l0VoltageDip;
          l0DipCountdown = l0VoltageDip ? 3.0 : 6.2;
          Audio.playVoltageDip(l0VoltageDip);
          dom.body.classList.toggle('is-l0-dip', l0VoltageDip);
          dom.edgeMeta.textContent = l0VoltageDip ? 'CLASS 1 · 44Hz 电压跌落' : SCENES.level0.meta;
          dom.statusPill.hidden = !l0VoltageDip;
          if (l0VoltageDip) {
            dom.statusPillText.textContent = '荧光镇流器压降 (44Hz)';
          }
        }
      }

      // 2) LEVEL 1: Blackout + 3D HRTF Directional Smiler Patrol Localization!
      if (sceneId === 'level1') {
        l1BlackoutCountdown -= 0.25;
        if (l1BlackoutCountdown <= 0) {
          l1Blackout = !l1Blackout;
          l1BlackoutCountdown = l1Blackout ? 9.5 : 15.0;
          l1BlackoutElapsed = 0;
          l1PatrolStepsFired = 0;
          l1PatrolExposeSec = 0;
          l1FastMoveSec = 0;
          l1EyeStareSec = 0;
          if (l1Blackout) {
            l1PatrolSide = -l1PatrolSide; // Alternate left / right ear across blackouts
          } else {
            dom.atmoPatrolEdge.className = 'atmo-patrol-edge';
          }
          Audio.playLightsOut(l1Blackout);
          dom.body.dataset.mode = l1Blackout ? 'blackout' : 'horror';
          syncSpotSize();
          if (l1Blackout) {
            dom.litMaskWrap.classList.add('is-flicker-out');
            setTimeout(() => dom.litMaskWrap.classList.remove('is-flicker-out'), 360);
            showSubtitle('工业照明骤然跳闸——黑暗深处传来湿滑的脚步声。', 'warn', 3800);
          } else {
            showSubtitle('工业吊灯重新亮起。', null, 2200);
          }
        }

        dom.statusPill.hidden = false;
        dom.statusPill.classList.toggle('is-danger', l1Blackout);
        dom.cursor.classList.toggle('is-stillness', l1Blackout && mouse.speed < 4);
        dom.statusPillText.textContent = l1Blackout
          ? `断电熄灯 · 听声避魇 (${Math.ceil(l1BlackoutCountdown)}s)`
          : `供电波动 ${Math.ceil(l1BlackoutCountdown)}s`;

        if (l1Blackout) {
          l1BlackoutElapsed += 0.25;

          // Timed 3D HRTF advancing wet footsteps from left ear (-1) OR right ear (+1)
          if (l1PatrolStepsFired === 0 && l1BlackoutElapsed >= 1.25) {
            l1PatrolStepsFired = 1;
            Audio.playSpatialFootstep(l1PatrolSide * 4.2, -1.6, 0.56);
          } else if (l1PatrolStepsFired === 1 && l1BlackoutElapsed >= 2.5) {
            l1PatrolStepsFired = 2;
            Audio.playSpatialFootstep(l1PatrolSide * 2.9, -1.3, 0.74);
            Audio.playSpatialWhisper('whisper_behind', l1PatrolSide * 108, l1PatrolSide * 78, 1.3);
          } else if (l1PatrolStepsFired === 2 && l1BlackoutElapsed >= 3.75) {
            l1PatrolStepsFired = 3;
            Audio.playSpatialFootstep(l1PatrolSide * 1.8, -1.0, 0.9);
            dom.atmoPatrolEdge.className = 'atmo-patrol-edge ' + (l1PatrolSide < 0 ? 'is-left' : 'is-right');
          } else if (l1PatrolStepsFired === 3 && l1BlackoutElapsed >= 5.25) {
            l1PatrolStepsFired = 4;
            Audio.playSpatialFootstep(l1PatrolSide * 0.95, -0.7, 1.0);
          } else if (l1PatrolStepsFired === 4 && l1BlackoutElapsed >= 8.5) {
            l1PatrolStepsFired = 5;
            dom.atmoPatrolEdge.className = 'atmo-patrol-edge';
            Audio.playSpatialFootstep(l1PatrolSide * 3.4, 2.2, 0.42);
            state.l1PatrolsSurvived += 1;
            saveState();
            showSubtitle('湿滑的脚步擦过另一侧黑暗，缓缓远去了……', 'whisper', 3200);
          }

          // Rule A: Sudden panicked mouse jerking alerts Smiler
          if (mouse.speed > 28) {
            l1FastMoveSec += 0.25;
            Audio.playHeartbeat(0.95);
            dom.cursor.classList.add('is-shaking');
            if (l1FastMoveSec >= 0.75) {
              triggerScareAndDeath('smiler', {
                respawn: 'level1',
                title: '剧烈晃动的光束引来了笑魇',
                desc: '你在 Level 1 熄灯期间剧烈甩动光束，直接暴露了位置。断电时请缓慢移动光圈并保持冷静。',
              });
              return;
            }
          } else {
            l1FastMoveSec = Math.max(0, l1FastMoveSec - 0.15);
            dom.cursor.classList.remove('is-shaking');
          }

          // Rule B: Shining directly at the glowing eyes behind the pillar
          if (hoveredHotspot && hoveredHotspot.id === 'shadow_eyes_trap') {
            l1EyeStareSec += 0.25;
            Audio.playHeartbeat(0.88);
            if (l1EyeStareSec >= 0.9) {
              triggerScareAndDeath('smiler', {
                respawn: 'level1',
                title: '你不该把光束直照那双白眼',
                desc: '强光激怒了暗柱后的 Entity 3「笑魇」。',
              });
              return;
            }
          } else {
            l1EyeStareSec = 0;
          }

          // Rule C: True 3D Binaural Directional Avoidance (t = 5.5s..8.25s)
          if (l1BlackoutElapsed >= 5.5 && l1BlackoutElapsed <= 8.25) {
            const nx = beam.x / Math.max(1, getStageSize().w);
            const exposed = l1PatrolSide < 0 ? nx < 0.44 : nx > 0.56;
            if (exposed) {
              l1PatrolExposeSec += 0.25;
              Audio.playHeartbeat(0.96);
              dom.cursor.classList.add('is-shaking');
              if (l1PatrolExposeSec >= 1.0) {
                triggerScareAndDeath('smiler', {
                  respawn: 'level1',
                  title: '笑魇从脚步逼近的一侧扑了过来',
                  desc: `熄灯期间巡游脚步正从${l1PatrolSide < 0 ? '左侧' : '右侧'}贴近，而你的探照光圈仍停留在同一侧。请根据耳机方位（与边缘微暗动静）缓缓将光圈避向相反半屏。`,
                });
                return;
              }
            } else {
              l1PatrolExposeSec = Math.max(0, l1PatrolExposeSec - 0.15);
            }
          }
        }
      }

      // 3) LEVEL 2: Rising Thermal Hazard + Vanishing Point Gaze Terror
      if (sceneId === 'level2' || sceneId === 'l2_valves') {
        if (!state.l2Solved) {
          state.l2Temp = Math.min(50.8, +(state.l2Temp + 0.07).toFixed(2));
        } else if (state.l2Temp > 26.8) {
          state.l2Temp = Math.max(26.8, +(state.l2Temp - 0.45).toFixed(2));
        }
        dom.atmoHeat.style.opacity = state.l2Solved ? '0' : String(Math.max(0.12, (state.l2Temp - 35) / 14));
        Audio.setSteamIntensity(state.l2Solved ? 0.08 : 0.45 + Math.max(0, (state.l2Temp - 36) / 16));

        dom.statusPill.hidden = false;
        dom.statusPill.classList.toggle('is-danger', !state.l2Solved && state.l2Temp >= 43);
        dom.statusPillText.textContent = state.l2Solved
          ? `管压平衡 · ${state.l2Temp.toFixed(1)}°C`
          : `管壁高温 · ${state.l2Temp.toFixed(1)}°C`;

        if (sceneId === 'level2' && hoveredHotspot && hoveredHotspot.id === 'dark_vanishing_gaze') {
          l2DarkStareSec += 0.25;
          dom.cursor.classList.add('is-shaking');
          if (l2DarkStareSec === 0.75) {
            Audio.playHeartbeat(0.8);
            showSubtitle('漆黑走廊尽头好像有什么东西抬头看向了你……', 'warn', 2200);
          }
          if (l2DarkStareSec >= 2.25) {
            triggerScareAndDeath('pipe', {
              respawn: 'level2',
              title: '走廊深处的暗影冲了出来',
              desc: '你把光圈在 Level 2 漆黑走廊尽头停留了太久。',
            });
            return;
          }
        } else {
          l2DarkStareSec = 0;
          dom.cursor.classList.remove('is-shaking');
        }
      }

      // 4) LEVEL 4 CORRIDOR: Real Wikidot Line-of-Sight Vanishing Door!
      if (sceneId === 'l4_corridor' && !l4LeftDoorVanished) {
        const nx = beam.x / Math.max(1, getStageSize().w);
        if (nx > 0.62 || (hoveredHotspot && hoveredHotspot.id === 'bait_neon_door')) {
          l4LookAwaySec += 0.25;
          if (l4LookAwaySec === 1.5) {
            showSubtitle('左侧维护门的方向好像传来墙灰剥落的轻响……', 'whisper', 2400);
          }
          if (l4LookAwaySec >= 3.25) {
            l4LeftDoorVanished = true;
            renderSceneSVGs('l4_corridor');
            triggerSoftScare(-1, '你盯着右侧太久——视线之外，左侧那扇维护门竟彻底融入混凝土墙消失了。', true);
          }
        } else {
          l4LookAwaySec = Math.max(0, l4LookAwaySec - 0.5);
        }
      }

      // 5) THE END: 3-Knock 3D Binaural Acoustic Escape Protocol!
      if (sceneId === 'the_end' && state.endDeceptionCleared && !state.endDoorOpen) {
        const safeFocus = !hoveredHotspot || (hoveredHotspot.id !== 'end_crt_bait' && hoveredHotspot.id !== 'end_aisle_shadow');
        const isCalm = mouse.speed < 4.5 && safeFocus;
        dom.statusPill.hidden = false;
        dom.cursor.classList.toggle('is-stillness', isCalm);

        if (isCalm) {
          endStillSec += 0.25;
          const frac = Math.min(1, endStillSec / 8.0);
          dom.ocProgress.style.strokeDashoffset = String(226.19 * (1 - frac));

          if (endStillSec >= 3.0 && state.endKnocksHeard < 1) {
            state.endKnocksHeard = 1;
            Audio.playSpatialKnock(3.2, -1.0);
            showSubtitle('寂静中，右侧书架深处传来第一声空洞的木门轻叩……', 'whisper', 2800);
          } else if (endStillSec >= 5.5 && state.endKnocksHeard < 2) {
            state.endKnocksHeard = 2;
            Audio.playSpatialKnock(2.8, -0.9);
            showSubtitle('第二声轻叩从同一方向响起……', 'whisper', 2800);
          } else if (endStillSec >= 8.0 && state.endKnocksHeard < 3) {
            state.endKnocksHeard = 3;
            state.endDoorOpen = true;
            dom.ocProgress.style.strokeDashoffset = '226.19';
            Audio.playSpatialKnock(2.4, -0.8);
            setTimeout(() => Audio.playDoorUnlock(), 240);
            showSubtitle('第三声轻叩落下，右侧浅木暗门的黄铜锁舌悄然弹开。', null, 5200);
            resetZoneStuck();
            saveState();
          }

          dom.statusPillText.textContent = state.endDoorOpen
            ? '右侧浅木暗门已松开'
            : `-6.2 dB · 静默聆听 (${state.endKnocksHeard}/3 叩声)`;
        } else {
          endStillSec = Math.max(0, endStillSec - 0.5);
          dom.ocProgress.style.strokeDashoffset = String(226.19 * (1 - endStillSec / 8.0));
          dom.statusPillText.textContent = '-6.2 dB · 死寂';
        }
      }
    }, 250);
  }

  /* ========================================================================
     13. Hold-to-No-Clip / Key Turn Physics
     ======================================================================== */
  function startHold(hs, onComplete) {
    cancelHold();
    holdTarget = hs;
    holdStart = performance.now();
    dom.parallax.classList.add('is-noclip-squeeze');
    Audio.playHeartbeat(0.7);

    const circ = 226.19;
    function step(now) {
      const p = Math.min(1, (now - holdStart) / hs.holdMs);
      dom.ocProgress.style.strokeDashoffset = String(circ * (1 - p));
      if (p >= 1) {
        cancelHold();
        onComplete();
        return;
      }
      holdRAF = requestAnimationFrame(step);
    }
    holdRAF = requestAnimationFrame(step);
  }

  function cancelHold() {
    if (holdRAF) {
      cancelAnimationFrame(holdRAF);
      holdRAF = null;
    }
    holdTarget = null;
    holdOrigin = null;
    dom.ocProgress.style.strokeDashoffset = '226.19';
    dom.parallax.classList.remove('is-noclip-squeeze');
  }

  /* ========================================================================
     14. Zero-Latency Multi-Frame A24 Jumpscare & Hybrid Death Penalty Engine
     ======================================================================== */
  function triggerScareAndDeath(scareId, cfg) {
    if (isScarePlaying) return;
    isScarePlaying = true;
    cancelHold();
    closeAllModals();
    dom.atmoPatrolEdge.className = 'atmo-patrol-edge';
    dom.body.classList.remove('is-l0-dip');

    const scare = SCARES[scareId];
    const zone = SCENES[state.scene].zone;
    state.deaths += 1;
    state.scaresTriggered += 1;
    state.deathsByZone[zone] = (state.deathsByZone[zone] || 0) + 1;
    if (cfg.maliciousTag && !state.maliciousTrapsHit.includes(cfg.maliciousTag)) {
      state.maliciousTrapsHit.push(cfg.maliciousTag);
    }
    saveState();

    Audio.playJumpscare(scare.audioVariant);
    dom.scareOverlay.hidden = false;
    dom.scareFlash.classList.remove('is-strobe');
    void dom.scareFlash.offsetWidth;
    dom.scareFlash.classList.add('is-strobe');

    let idx = 0;
    function showNextFrame() {
      if (idx >= scare.frames.length) {
        dom.scareOverlay.hidden = true;
        showDeathScreen(scare.entityName, cfg);
        return;
      }
      dom.scareImg.src = resolveAsset(scare.frames[idx]);
      const dur = scare.durations[idx] || 140;
      idx += 1;
      setTimeout(showNextFrame, dur);
    }
    requestAnimationFrame(showNextFrame);
  }

  function showDeathScreen(entityName, cfg) {
    pendingRespawnScene = cfg.respawn || 'level0';
    dom.body.classList.add('has-modal');
    dom.deathTag.textContent = cfg.maliciousTag
      ? `MALICIOUS TRAP TRIGGERED // ${entityName}`
      : `SIGNAL LOST // ${entityName}`;
    dom.deathTitle.textContent = cfg.title || '你死了';
    dom.deathDesc.textContent = cfg.desc;
    dom.deathStats.textContent = cfg.maliciousTag
      ? `累计死亡 ${state.deaths} 次 · 恶意陷阱惩罚：已被强制拖回「${SCENES[pendingRespawnScene].title}」`
      : `累计死亡 ${state.deaths} 次 · 将退回当前层级起点「${SCENES[pendingRespawnScene].title}」`;
    dom.btnRespawn.textContent = cfg.maliciousTag ? '从被拖回的层级醒来' : '在当前层起点醒来';
    dom.deathScreen.hidden = false;
  }

  /* ========================================================================
     15. Hotspot Action Router (All 22 Rooms & 5 World-Class Puzzles)
     ======================================================================== */
  function onHotspotTrigger(sceneId, hsId) {
    if (isScarePlaying || isTransitioning) return;
    idleInHorrorSec = 0;

    // ACT 0: FRONTROOMS
    if (sceneId === 'entry_atrium') {
      if (hsId === 'bench') {
        Audio.playClick();
        showSubtitle('整块温润的石灰岩长椅，午后的阳光安静得近乎静止。');
      } else if (hsId === 'to_corridor04') {
        goToScene('entry', { code: 'GALLERY // CORRIDOR 04' });
      }
      return;
    }

    if (sceneId === 'entry') {
      if (hsId === 'gallery_end') {
        Audio.playClick();
        showSubtitle('尽头的混凝土冰冷坚硬；只有右侧那道垂直接缝在渗出不属于自然光的淡黄微芒。');
      } else if (hsId === 'wall_seam') {
        goToScene('level0', { noclip: true, code: 'NO-CLIP // FALLING OUT OF REALITY' });
      }
      return;
    }

    // ACT 1: LEVEL 0 & MANILA ROOM
    if (sceneId === 'level0') {
      if (hsId === 'sticky_note') {
        Audio.playClick();
        showSubtitle('发黄便利贴的字迹颤抖：「别信直线走廊。只有按柱子上的节奏打断回环，素色静室才会显形。」', null, 5200);
      } else if (hsId === 'pillar_scratches') {
        Audio.playClick();
        showSubtitle('炭笔深深刻进墙纸：「潮壁敲两声，探暗即退，素门现。」——旁边还有无数焦躁的「正」字划痕。', 'whisper', 5200);
      } else if (hsId === 'hallway_deep') {
        goToScene('l0_deep', { code: 'LEVEL 0 // NON-EUCLIDEAN DRIFT' });
      } else if (hsId === 'dark_wall_noclip') {
        goToScene('level1', { noclip: true, code: '44Hz BREACH // DESCENDING TO LEVEL 1' });
      }
      return;
    }

    if (sceneId === 'l0_deep') {
      if (hsId === 'left_dark_hall') {
        if (state.l0BlisterTaps >= 2) {
          state.l0DeadendVisitedAfterTap = true;
          saveState();
        }
        goToScene('l0_deadend', { code: 'CORRIDOR // LIGHTS FAILED' });
      } else if (hsId === 'blistered_wall') {
        state.l0BlisterTaps += 1;
        Audio.playSpatialKnock(0.15, -1.2);
        saveState();
        if (state.l0BlisterTaps === 1) {
          showSubtitle('受潮起泡的墙纸背后竟传来异常干爽的空腔回响（1/2）。', null, 3800);
        } else if (state.l0BlisterTaps === 2) {
          showSubtitle('第二声敲击让远处的 60Hz 嗡鸣短暂停了一拍——左侧暗廊的方向仿佛被拉长了。', 'whisper', 4600);
        } else {
          showSubtitle('墙后空腔仍在共鸣，但只靠继续敲墙并没有进一步变化。', null, 3200);
        }
      } else if (hsId === 'manila_door') {
        if (state.l0ManilaUnlocked) {
          goToScene('manila', { code: 'ANOMALOUS SHELTER // MANILA ROOM' });
        } else {
          // Non-Euclidean Spatial Loop!
          state.l0RoomNumber = ((state.l0RoomNumber * 7 + 5) % 89) + 10;
          saveState();
          dom.transitionVeil.classList.add('is-active');
          dom.transitionCode.textContent = `NON-EUCLIDEAN LOOP // SECTOR #${String(state.l0RoomNumber).padStart(3, '0')}`;
          Audio.playStep();
          setTimeout(() => {
            dom.transitionVeil.classList.remove('is-active');
            dom.edgeMeta.textContent = `NON-EUCLIDEAN · SECTOR #${String(state.l0RoomNumber).padStart(3, '0')}`;
            triggerSoftScare(-1, '推开门框，里面仍是同一条发霉的黄墙纸走廊……你的空间相位仍在原地打转。');
          }, 300);
        }
      }
      return;
    }

    if (sceneId === 'l0_deadend') {
      if (hsId === 'puddle_inspect') {
        Audio.playClick();
        showSubtitle('浑浊水渍的倒影里，裂开的墙纸后似乎贴着一根极细的黑影。', 'warn', 4200);
      } else if (hsId === 'torn_slit_trap') {
        triggerScareAndDeath('lurker', {
          respawn: 'level0',
          title: '裂缝里的东西抓住了你',
          desc: '死胡同里裂开的墙纸后面根本不是出口，而是一处暗影伏击点。',
        });
      }
      return;
    }

    if (sceneId === 'manila') {
      if (hsId === 'exit_manila') {
        goToScene('level0', { code: 'RETURNING // LEVEL 0 LOBBY' });
      } else if (hsId === 'inspect_desk') {
        goToScene('manila_desk', { code: 'M.E.G. ARCHIVE // DESK' });
      }
      return;
    }

    if (sceneId === 'manila_desk') {
      if (hsId === 'read_binder') {
        Audio.playClick();
        state.readManilaManual = true;
        unlockNote('manila');
        unlockNote('noclip');
        resetZoneStuck();
        saveState();
        showSubtitle(
          'M.E.G. 手册：「① 马尼拉房是死胡同；主厅右侧暗墙仅在荧光灯周期性压降变暗（44Hz）的窗口内可切出至 Level 1。② 枢纽残片 I/III：从 Level 1 入口廊直走穿门到底后，先原路折返。」',
          null,
          7500
        );
      } else if (hsId === 'brass_compass') {
        Audio.playClick();
        showSubtitle('黄铜罗盘的指针正在毫无规律地缓慢打转——常规方向在这里毫无意义。');
      }
      return;
    }

    // ACT 2: LEVEL 1 HABITABLE ZONE
    if (sceneId === 'level1') {
      if (hsId === 'shadow_eyes_trap') {
        triggerScareAndDeath('smiler', {
          respawn: 'level1',
          title: '你惊动了柱后的笑魇',
          desc: '黑暗中那对反光白点正是 Entity 3「笑魇」。',
        });
      } else if (hsId === 'crates_closeup') {
        if (l1Blackout) {
          Audio.playWarning();
          showSubtitle('断电漆黑中摸索补给箱太危险。', 'warn', 2800);
        } else {
          goToScene('l1_crates', { code: 'LEVEL 1 // SUPPLY CRATES' });
        }
      } else if (hsId === 'pillar_chalk') {
        Audio.playClick();
        if (state.hasFlashlight && state.uvMode) {
          state.l1SawUVPillar = true;
          saveState();
          showSubtitle('365nm 紫外光显影出清晰的荧光勘探标记：「SECTOR 47 // HUB II/III : L → R → L → R」。', null, 6000);
        } else {
          showSubtitle('混凝土柱面上只有极淡的擦痕与「365nm」字样，普通白光下几乎看不清具体内容。', 'whisper', 4600);
        }
      } else if (hsId === 'hub_corridor') {
        if (l1Blackout) {
          Audio.playWarning();
          showSubtitle('熄灯时无法辨认岔路方向。', 'warn', 2600);
        } else {
          state.hubSeq = 0;
          goToScene('l1_fork', { code: 'LEVEL 1 // HUB JUNCTION' });
        }
      } else if (hsId === 'to_l1_l2') {
        if (l1Blackout) {
          triggerScareAndDeath('smiler', {
            respawn: 'level1',
            title: '你在停电时闯进了黑暗走廊',
            desc: 'Level 1 熄灯期间黑暗深处实体极其活跃，贸然冲向门道等于自投罗网。',
          });
        } else {
          goToScene('l1_to_l2', { code: 'EXTENDED CORRIDOR // LEVEL 1 → 2' });
        }
      }
      return;
    }

    if (sceneId === 'l1_crates') {
      if (hsId === 'take_supplies') {
        if (!state.l1CrateTaken) {
          state.l1CrateTaken = true;
          state.almondWater += 2;
          state.hasFlashlight = true;
          Audio.playAlmondWater();
          updateAlmondButton();
          syncUVVisuals();
          syncSpotSize();
          saveState();
          showSubtitle('取得 2 瓶 Object 1 杏仁水与 M.E.G. 双光谱手电！按 F 键或鼠标右键可切换 365nm 紫外光谱。', null, 5800);
        } else {
          Audio.playClick();
          showSubtitle('塑料补给箱已经空了。');
        }
      } else if (hsId === 'cursed_box') {
        state.l1CursedBoxClicks += 1;
        saveState();
        if (state.l1CursedBoxClicks === 1) {
          Audio.playWarning();
          showSubtitle('箱里散落着断蜡笔、一束黑色人发与生锈螺栓——箱底阴影深处仿佛动了一下。', 'warn', 4800);
        } else {
          triggerScareAndDeath('lurker', {
            respawn: 'level1',
            title: '阴影从补给箱深处猛扑了出来',
            desc: 'Level 1 的随机补给箱并不总是安全的，对散发不祥气息的杂物箱切忌贪心。',
          });
        }
      }
      return;
    }

    // REAL FIRST-PERSON WIKIDOT HUB SEQUENCE (l1_fork & l1_doors)
    if (sceneId === 'l1_fork') {
      if (hsId === 'fork_center_doubleback') {
        if (state.hubSeq === 0) {
          Audio.playDoorUnlock();
          state.hubSeq = 1;
          showSubtitle('你沿主廊直行穿门到底后原路折返——原本平直的墙壁两侧骤然裂出了两道新岔廊。', null, 4500);
        } else {
          Audio.playClick();
          showSubtitle(`当前已折返并记录 ${state.hubSeq - 1}/4 步转向。`);
        }
        return;
      }

      if (state.hubSeq === 0) {
        Audio.playWarning();
        showSubtitle('岔廊里空无一物，仿佛缺少某个起始动作。', 'warn', 3600);
        return;
      }

      const needLeft = state.hubSeq === 1 || state.hubSeq === 3;
      const pickedLeft = hsId === 'fork_left';
      if (pickedLeft === needLeft) {
        Audio.playStep();
        state.hubSeq += 1;
        if (state.hubSeq >= 5) {
          goToScene('l1_doors', { code: 'DIVERGENCE 4/4 // TWIN DOORS' });
        } else {
          dom.transitionVeil.classList.add('is-active');
          dom.transitionCode.textContent = pickedLeft ? 'TURN LEFT // NEXT DIVERGENCE' : 'TURN RIGHT // NEXT DIVERGENCE';
          setTimeout(() => {
            dom.transitionVeil.classList.remove('is-active');
            showSubtitle(`步法吻合（${state.hubSeq - 1}/4）——前方再度裂出左右分岔。`, null, 2400);
          }, 260);
        }
      } else {
        Audio.playWarning();
        state.hubSeq = 0;
        showSubtitle('方向错了——空间瞬间洗牌，将你抛回了 Level 1 仓库大厅。', 'warn', 4200);
        goToScene('level1', { code: 'SPATIAL RESET // WRONG TURN' });
      }
      return;
    }

    if (sceneId === 'l1_doors') {
      if (state.hubSeq === 5 && hsId === 'door_b') {
        Audio.playDoorUnlock();
        state.hubSeq = 6;
        dom.transitionVeil.classList.add('is-active');
        dom.transitionCode.textContent = 'DOOR B // IDENTICAL CHAMBER';
        setTimeout(() => {
          dom.transitionVeil.classList.remove('is-active');
          showSubtitle('推开 B 门后，眼前竟是一间一模一样的双门静室。', null, 4200);
        }, 380);
      } else if (state.hubSeq === 6 && hsId === 'door_a') {
        Audio.playDoorUnlock();
        state.hubSeq = 7;
        goToScene('hub', { code: 'DOOR A VERIFIED // ENTERING THE HUB' });
      } else {
        Audio.playWarning();
        state.hubSeq = 0;
        showSubtitle('推错了门——空间瞬间将你抛回 Level 1 仓库大厅。', 'warn', 4200);
        goToScene('level1', { code: 'WRONG DOOR // DISPLACED TO LEVEL 1' });
      }
      return;
    }

    if (sceneId === 'l1_to_l2') {
      if (hsId === 'pipes_preview') {
        Audio.playClick();
        showSubtitle('湿冷的混凝土墙壁开始密集爬满渗出黑色黏液的锈蚀铁管，空气明显升温。');
      } else if (hsId === 'enter_level2') {
        goToScene('level2', { code: 'LEVEL 2 // PIPE DREAMS' });
      }
      return;
    }

    // ACT 3: LEVEL 2 PIPE DREAMS
    if (sceneId === 'level2') {
      if (hsId === 'valves_closeup') {
        goToScene('l2_valves', { code: 'MANIFOLD // COUPLED VALVES' });
      } else if (hsId === 'dark_vanishing_gaze') {
        goToScene('l2_dark', { code: 'WARNING // EXTREME HEAT ZONE' });
      } else if (hsId === 'l2_to_l4_door') {
        if (!state.l2Solved) {
          Audio.playWarning();
          showSubtitle('滚烫的高压蒸汽柱死死封住了维护门前的窄道。', 'warn', 3800);
        } else {
          Audio.playDoorUnlock();
          goToScene('level4', { code: 'UNLOCKED DOOR // ENTERING LEVEL 4' });
        }
      }
      return;
    }

    if (sceneId === 'l2_valves') {
      handleCoupledValveClick(hsId);
      return;
    }

    if (sceneId === 'l2_dark') {
      if (hsId === 'dark_entity_approach') {
        triggerScareAndDeath('pipe', {
          respawn: 'level2',
          title: '高温死廊里的潜行者扑了上来',
          desc: '超过 48°C 的管道走廊深处是 Level 2 最致命的区域。',
        });
      }
      return;
    }

    // ACT 4: LEVEL 4 & THE END
    if (sceneId === 'level4') {
      if (hsId === 'omega_crt') {
        openTerminal();
      } else if (hsId === 'golden_window') {
        triggerScareAndDeath('window', {
          respawn: 'level1',
          maliciousTag: '中招 Level 4 金色「窗户」陷阱（被恶意拖回 Level 1）',
          title: '玻璃爆裂——那不是前厅的阳光',
          desc: 'Entity 2「窗户」撕碎玻璃抓住了你！在 Level 4，唯一未被涂黑的温暖窗户是致命捕食陷阱。作为惩罚，你被恶意拖回了 Level 1。',
        });
      } else if (hsId === 'l4_exit_hall') {
        goToScene('l4_corridor', { code: 'LEVEL 4 // CORRIDOR FORK' });
      }
      return;
    }

    if (sceneId === 'l4_corridor') {
      if (hsId === 'return_to_l2') {
        if (l4LeftDoorVanished) {
          Audio.playWarning();
          showSubtitle('这里只剩冰冷粗糙的混凝土墙面——你背离出口太久了，只能先退回办公大厅重新寻找。', 'warn', 4600);
        } else {
          goToScene('level2', { code: 'LINE OF SIGHT HELD // LEVEL 2' });
        }
      } else if (hsId === 'bait_neon_door') {
        goToScene('the_end', { code: 'EXIT SIGN // CONNECTION REDIRECT...' });
      }
      return;
    }

    if (sceneId === 'the_end') {
      if (hsId === 'end_crt_bait') {
        triggerScareAndDeath('the_end', {
          respawn: 'level0',
          maliciousTag: '手贱操作「终末」老式电脑（被恶意流放回 Level 0）',
          title: '你触碰了不该碰的终端',
          desc: '绝对不可操作「终末（The End）」中央那台老式电脑！失控的伪现实瞬间崩塌，将你恶意流放回了 Level 0。',
        });
      } else if (hsId === 'end_aisle_shadow') {
        triggerScareAndDeath('the_end', {
          respawn: 'level1',
          maliciousTag: '在「终末」书架间惊动异常人影',
          title: '书架深处的静默人影动了',
          desc: '在 -6.2 dB 的死寂图书馆里，切忌招惹书架深处的静默异变身影。',
        });
      } else if (hsId === 'end_escape_door') {
        if (state.endDoorOpen) {
          Audio.playDoorUnlock();
          goToScene('level1', { code: 'ESCAPED FALSE ENDING // LEVEL 1' });
        } else {
          Audio.playClick();
          showSubtitle('浅木暗门目前纹丝不动。整座大厅死寂得能听见自己的心跳。', 'whisper', 3800);
        }
      }
      return;
    }

    // ACT 5: THE HUB
    if (sceneId === 'hub') {
      if (hsId === 'hub_row7_back') {
        goToScene('level1', { code: 'ROW 07 PERMANENT DOOR // LEVEL 1' });
      } else if (hsId === 'hub_tunnel_deep') {
        Audio.playClick();
        showSubtitle('笔直无尽的地下沥青大道通向无数未知层级。右侧门缝下正渗出翡翠色的水波微光。');
      } else if (hsId === 'hub_door37_approach') {
        goToScene('hub_door37', { code: 'THE HUB // VAULT DOOR 037' });
      }
      return;
    }

    if (sceneId === 'hub_door37') {
      if (hsId === 'threshold_glow') {
        Audio.playClick();
        showSubtitle('门缝下漏出的不是冷荧光，而是清澈温润的日光与水波折射光斑。');
      } else if (hsId === 'unlock_door37') {
        Audio.playDoorUnlock();
        goToScene('level37', { noclip: false, code: 'KEY #037 ACCEPTED // ONE-WAY TO SUBLIMITY' });
      }
      return;
    }

    // ACT 6: LEVEL 37 SUBLIMITY (4-Notch True Acoustic & Standing-Wave Phase Lock!)
    if (sceneId === 'level37') {
      if (hsId.startsWith('sky_')) {
        const idx = Number(hsId.split('_')[1]);
        state.l37Notches[idx] = (state.l37Notches[idx] + 1) % 4;
        const lockedCount = getL37LockedCount();
        const curFreqs = getL37CurrentFreqs();

        Audio.playSkylightHarmony(curFreqs, lockedCount === 3);
        Audio.setPoolHarmony(lockedCount);
        renderSceneSVGs('level37');
        saveState();

        if (lockedCount === 3) {
          resetZoneStuck();
          showSubtitle('刺耳拍频骤然消融——三座天窗在水面凝出完美的金色同心驻波，圣殿唱诗在白瓷穹顶下回荡！', null, 6000);
        } else if (state.l37Notches[idx] === SKY_TARGETS[idx]) {
          showSubtitle(`第 ${idx + 1} 座天窗切换至档位 ${ROMAN_NOTCHES[state.l37Notches[idx]]}——这一道水面波纹彻底归于平静金色。`, null, 3600);
        } else {
          showSubtitle(`第 ${idx + 1} 座天窗切换至档位 ${ROMAN_NOTCHES[state.l37Notches[idx]]}，水面干涉波纹仍在轻微错频抖动。`, 'whisper', 2800);
        }
      } else if (hsId === 'enter_sanctuary_steps') {
        if (getL37LockedCount() === 3) {
          goToScene('l37_steps', { code: 'SUBLIMITY // ASCENDING SANCTUARY' });
        } else {
          Audio.playClick();
          showSubtitle('三座天窗的水面声光波纹尚未达成完全和谐共振。', 'whisper', 3400);
        }
      } else if (hsId === 'deep_tunnel_l43') {
        Audio.playChime(220);
        openEndingDossier('deep43');
      }
      return;
    }

    if (sceneId === 'l37_steps' && hsId === 'finish_true_ending') {
      Audio.playChime(523.25);
      openEndingDossier('sublimity');
    }
  }

  /* ========================================================================
     16. Level 2 True 3x3 Coupled Hydraulic Pressure Matrix Engine
     ======================================================================== */
  function handleCoupledValveClick(hsId) {
    if (hsId === 'valve_reset') {
      if (state.l2Solved) {
        Audio.playClick();
        showSubtitle('管压已锁定在绿色平衡带，无需复位。');
        return;
      }
      Audio.playDoorUnlock();
      state.l2Pressures = { a: L2_INIT.a, b: L2_INIT.b, c: L2_INIT.c };
      renderSceneSVGs('l2_valves');
      saveState();
      showSubtitle('拉动复位拉杆，三路管压重置为初始读数（70 / 55 / 80 bar）。', null, 3400);
      return;
    }

    if (state.l2Solved) {
      Audio.playClick();
      showSubtitle('三组压力表指针已全部锁定在 30–40 bar 绿区，可以退回走廊推开 Level 4 维护门。');
      return;
    }

    const delta = L2_MATRIX[hsId];
    if (!delta) return;

    Audio.playValveTurn();
    const p = state.l2Pressures;
    p.a = Math.max(5, p.a + delta.a);
    p.b = Math.max(5, p.b + delta.b);
    p.c = Math.max(5, p.c + delta.c);

    // Check catastrophic overpressure burst (>= 105 bar)
    if (p.a >= 105 || p.b >= 105 || p.c >= 105) {
      state.l2Pressures = { a: L2_INIT.a, b: L2_INIT.b, c: L2_INIT.c };
      saveState();
      triggerScareAndDeath('pipe', {
        respawn: 'level2',
        title: '管压冲破 105 bar 极限——爆管引来了潜行者',
        desc: '耦合管路失衡导致蒸汽管道瞬间炸裂，滚烫黑液与暗影潜行者同时吞没了走廊。请依据铜牌比例小心配平三路压力（超压前可随时拉动下方复位杆）。',
      });
      return;
    }

    // Check simultaneous green safe band (30..40 bar for A, B, and C!)
    if (p.a >= 30 && p.a <= 40 && p.b >= 30 && p.b <= 40 && p.c >= 30 && p.c <= 40) {
      state.l2Solved = true;
      state.l2Temp = 26.8;
      resetZoneStuck();
      Audio.playDoorUnlock();
      showSubtitle(`三路管压同步落入绿区（${p.a} / ${p.b} / ${p.c} bar）！门前的滚烫蒸汽彻底散去。`, null, 5800);
    } else {
      const greenCount = [p.a, p.b, p.c].filter((v) => v >= 30 && v <= 40).length;
      showSubtitle(`当前耦合管压：A ${p.a} · B ${p.b} · C ${p.c} bar（${greenCount}/3 进入 30–40 绿带）`, null, 3200);
    }

    renderSceneSVGs('l2_valves');
    saveState();
  }

  /* ========================================================================
     17. Diegetic Modals (Omega Cipher Terminal, Fake-End, Map + 60s Radio, Finale)
     ======================================================================== */
  function openModal(el) {
    dom.body.classList.add('has-modal');
    el.hidden = false;
  }

  function closeAllModals() {
    [dom.modalTerminal, dom.modalFakeEnd, dom.modalMap, dom.modalEnding, dom.deathScreen].forEach((m) => {
      m.hidden = true;
    });
    if (active) dom.body.classList.remove('has-modal');
  }

  function openTerminal() {
    Audio.playTerminalKey();
    renderTermFiles();
    renderTermBody(activeTermFile);
    openModal(dom.modalTerminal);
    setTimeout(() => dom.termInput.focus(), 60);
  }

  function renderTermFiles() {
    dom.termFiles.innerHTML = '';
    TERMINAL_FILES.forEach((f) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'term-tab' + (f.id === activeTermFile ? ' is-active' : '');
      b.textContent = f.name;
      b.addEventListener('click', () => {
        Audio.playTerminalKey();
        activeTermFile = f.id;
        renderTermFiles();
        renderTermBody(f.id);
      });
      dom.termFiles.appendChild(b);
    });
  }

  function renderTermBody(fileId) {
    const f = TERMINAL_FILES.find((x) => x.id === fileId) || TERMINAL_FILES[0];
    dom.termView.textContent = f.body;
    if (fileId === 'hub_doc' && !state.readHubDoc) {
      state.readHubDoc = true;
      unlockNote('hub');
      saveState();
    }
    if (fileId === 'locker' && state.hasKey37) {
      const wrap = document.createElement('div');
      wrap.style.marginTop = '16px';
      wrap.innerHTML =
        '<span style="color:#8cf5d4;font-family:var(--font-mono);font-size:12px;">[状态：LOCKER-37 已解锁 · Level Key #37 已在随身物品中]</span>';
      dom.termView.appendChild(wrap);
    }
  }

  function runTerminalCmd(raw) {
    const cmd = raw.trim().toUpperCase().replace(/\s+/g, ' ');
    Audio.playTerminalKey();
    if (!cmd) return;

    const validCipher =
      cmd === 'UNLOCK 4709' ||
      cmd === '4709' ||
      cmd === 'UNLOCK LOCKER-37 4709' ||
      cmd === 'UNLOCK LOCKER37 4709' ||
      cmd === 'UNLOCK 37 4709';

    if (validCipher) {
      if (!state.hasKey37) {
        state.hasKey37 = true;
        resetZoneStuck();
        Audio.playDoorUnlock();
        dom.termView.textContent +=
          '\n\n> [OMEGA // AUTH 4709 ACCEPTED] 电磁保管柜已弹开！取得黄铜编号密钥【Level Key #37】。\n> 提示：保持对真实出口的视线锁定，带密钥退回 Level 2 → Level 1，拼齐全部三段枢纽残片进入地下中枢。';
        showSubtitle('动态授权码 4709 验证通过！已取得【Level Key #37】。', null, 5200);
        saveState();
      } else {
        dom.termView.textContent += '\n\n> [OMEGA] Level Key #37 已在你随身携带物中。';
      }
    } else if (cmd.startsWith('UNLOCK')) {
      Audio.playWarning();
      dom.termView.textContent +=
        '\n\n> [ACCESS DENIED] 动态口令无效。格式：UNLOCK <4位数字>（前 2 位来自 Level 1 柱面 365nm 紫外区号，后 2 位来自 Level 4 唯一未涂黑异常窗格编号）。';
    } else if (cmd === 'REFILL') {
      state.almondWater = Math.max(state.almondWater, 3);
      Audio.playAlmondWater();
      updateAlmondButton();
      saveState();
      dom.termView.textContent += '\n\n> [OMEGA] 办公区杏仁水冷水机已开启，你的 Object 1 杏仁水已补满至 3 瓶。';
    } else if (cmd === 'HELP') {
      dom.termView.textContent +=
        '\n\n> 可用终端指令：\n  UNLOCK <4位授权码> — 验证动态加密口令并开启 LOCKER-37\n  REFILL            — 补满 Object 1 杏仁水';
    } else {
      dom.termView.textContent += `\n\n> [ERR] 未知指令 "${cmd}"。请输入 HELP 查看可用指令。`;
    }
    dom.termView.scrollTop = dom.termView.scrollHeight;
  }

  function updateRadioUI() {
    const stuck = Math.min(60, state.zoneStuckSec);
    const remain = Math.max(0, 60 - state.zoneStuckSec);
    dom.radioBarFill.style.width = `${(stuck / 60) * 100}%`;

    if (remain > 0) {
      dom.btnRadioHint.disabled = true;
      dom.btnRadioHint.textContent = `捕获中 (${remain}s)`;
      dom.radioStatusText.textContent = `同一区域停滞满 60 秒后解锁隐晦短波思路（剩余 ${remain} 秒）`;
    } else {
      dom.btnRadioHint.disabled = false;
      dom.btnRadioHint.textContent = '接收隐晦短波思路';
      dom.radioStatusText.textContent = '已捕获微弱的 M.E.G. 加密频段（绝不直接剧透答案）';
    }
  }

  function openMapModal() {
    Audio.playClick();
    renderTopologySVG(dom.svgTopologyMap);
    updateRadioUI();

    const pills = [];
    if (state.almondWater > 0) pills.push({ t: 'Object 1 · 杏仁水', v: `×${state.almondWater}` });
    if (state.hasFlashlight) pills.push({ t: 'M.E.G. 双光谱手电', v: state.uvMode ? '365nm UV' : '白光/UV [F]' });
    if (state.readManilaManual) pills.push({ t: '枢纽残片 I/III', v: '直走穿门折返' });
    if (state.l1SawUVPillar) pills.push({ t: 'Level 1 紫外记录', v: 'SECTOR 47 · LRLR' });
    if (state.readHubDoc) pills.push({ t: '枢纽残片 III/III', v: '双门先 B 后 A' });
    if (state.l4SawUVWindow) pills.push({ t: 'Level 4 紫外记录', v: 'BAY 09' });
    if (state.hasKey37) pills.push({ t: 'Level Key #37', v: '黄铜密钥' });

    dom.mapInventory.innerHTML = pills.length
      ? pills.map((p) => `<span class="inv-pill">${p.t}<span class="inv-pill__tag">${p.v}</span></span>`).join('')
      : '<span class="inv-pill">暂未拾取任何随身物品或线索碎片</span>';

    dom.mapNotes.innerHTML = state.notesUnlocked.length
      ? state.notesUnlocked
          .map((k) => {
            const n = ARCHIVE_NOTES[k];
            return `<article class="note-card"><h3>${n.title}</h3><p>${n.body}</p></article>`;
          })
          .join('')
      : '<article class="note-card"><h3>尚无后室记录</h3><p>切出前厅进入后室后，每条符合社区规范的层级档案都会自动收录于此。</p></article>';

    openModal(dom.modalMap);
  }

  function openEndingDossier(type) {
    state.endingReached = type;
    saveState();

    const badges = [];
    if (state.readManilaManual) badges.push('非欧相位解读者');
    if (state.l1SawUVPillar) badges.push('365nm 紫外破译者');
    if (state.l1PatrolsSurvived > 0) badges.push('听声辨位避魇者');
    if (state.l2Solved) badges.push('压差矩阵解算师');
    if (state.endSawThrough) badges.push('一眼识破「终末」骗局');
    if (state.radioHintsUsed === 0) badges.push('零短波提示纯自解通关');
    if (state.deaths === 0) badges.push('零死无伤神级胆量');
    else if (state.deaths >= 3) badges.push('受惊体质认证（节目效果拉满）');

    const rank =
      type === 'sublimity' && state.deaths === 0 && state.radioHintsUsed === 0
        ? 'RANK S+'
        : type === 'sublimity' && state.deaths <= 2
        ? 'RANK S'
        : state.deaths <= 4
        ? 'RANK A'
        : 'RANK B';

    dom.endRank.textContent = rank;
    if (type === 'sublimity') {
      dom.endTitle.textContent = '真结局 · 抵达崇高圣殿（Level 37）';
      dom.endSub.textContent = 'SURVIVAL DIFFICULTY CLASS 0 — DEVOID OF ENTITIES';
      dom.endNarrative.textContent =
        '你凭借双光谱探照视野与双耳空间听觉，破解了 Level 0 的非欧回环与 44Hz 电压跌落窗口、在 Level 1 黑暗中听声避魇并提取紫外密文、算平了 Level 2 三联耦合高压矩阵、破译了 Level 4 跨层动态口令 4709 并守住视线法则，最终经地下枢纽步入纯白瓷砖与翡翠静水的 Class 0 圣殿——Level 37（崇高）。';
    } else {
      dom.endTitle.textContent = '隐藏结局 · 潜入深水暗道（Level 43）';
      dom.endSub.textContent = 'WIKIDOT CANONICAL DEEP EXIT — BEYOND SUBLIMITY';
      dom.endNarrative.textContent =
        '你没有选择停留在 Class 0 泳池圣殿的温柔日光里，而是涉水步入了 Level 37 右侧封闭幽暗的弯曲隧道。依据 Wikidot 正统档案，这条暗道通往 Level 43（而深潜池底则可能浮出于 Level 130）——你的后室深潜才刚刚开始。';
    }

    dom.endStats.innerHTML = `
      <div class="f-stat"><span>总耗时</span><strong>${formatTime(state.elapsedSec)}</strong></div>
      <div class="f-stat ${state.deaths > 0 ? 'f-stat--danger' : ''}"><span>死亡次数</span><strong>${state.deaths} 次</strong></div>
      <div class="f-stat ${state.scaresTriggered > 0 ? 'f-stat--danger' : ''}"><span>被吓次数</span><strong>${state.scaresTriggered} 次</strong></div>
      <div class="f-stat"><span>短波提示</span><strong>${state.radioHintsUsed} 次</strong></div>
    `;

    renderTopologySVG(dom.svgEndingMap);

    dom.endBadges.innerHTML = badges.length
      ? badges.map((b) => `<span class="f-badge">${b}</span>`).join('')
      : '<span class="f-badge">后室幸存勘探员</span>';

    dom.endTraps.textContent = state.maliciousTrapsHit.length
      ? `【本次中招的社区恶意陷阱】${state.maliciousTrapsHit.join('；')}。（Wikidot 注：正统后室无稳定保底直回前厅出口，抵达 Level 37 即最高安稳归宿。）`
      : '【零恶意陷阱中招】你识破并避开了所有社区致命诱饵！（Wikidot 注：正统后室无稳定保底直回前厅出口，抵达 Level 37 即最高安稳归宿。）';

    openModal(dom.modalEnding);
  }

  /* ========================================================================
     18. Global Events & Boot
     ======================================================================== */
  function bindEvents() {
    const handleViewportChange = () => {
      if (!isPortraitViewport() && softLandscape) {
        softLandscape = false;
      }
      syncStageLayout();
    };
    global.addEventListener('resize', handleViewportChange);
    global.addEventListener('orientationchange', () => setTimeout(handleViewportChange, 220));

    const bindTap = (el, fn) => {
      if (!el) return;
      let lastFire = 0;
      const fire = (e) => {
        const now = Date.now();
        if (now - lastFire < 380) return;
        lastFire = now;
        try {
          fn(e);
        } catch (err) {
          if (dom.introFoot) dom.introFoot.textContent = '[ERR] ' + (err && err.message ? err.message : String(err));
        }
      };
      el.addEventListener(
        'touchend',
        (e) => {
          e.preventDefault();
          fire(e);
        },
        { passive: false }
      );
      el.addEventListener('click', fire);
    };

    bindTap(dom.btnOrientToggle, () => {
      softLandscape = !softLandscape;
      syncStageLayout();
      const { w, h } = getStageSize();
      mouse.x = w * 0.5;
      mouse.y = h * 0.5;
      beam.x = w * 0.5;
      beam.y = h * 0.5;
      Audio.playClick(softLandscape ? 660 : 480);
    });

    const onMove = (stageX, stageY, teleport) => {
      if (teleport) {
        mouse.vx = 0;
        mouse.vy = 0;
        mouse.speed = 0;
      } else {
        const dx = stageX - mouse.x;
        const dy = stageY - mouse.y;
        mouse.vx = dx;
        mouse.vy = dy;
        mouse.speed = Math.hypot(dx, dy);
      }
      mouse.x = stageX;
      mouse.y = stageY;
      mouse.lastMoveAt = performance.now();
    };

    // Mouse / Pen Pointer Events (ignore touch here since native touch events handle mobile QQ cleanly!)
    document.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'touch') return;
      const pt = screenToStage(e.clientX, e.clientY);
      onMove(pt.x, pt.y, false);
    });
    document.addEventListener('pointerdown', (e) => {
      Audio.resumeIfSuspended();
      if (e.pointerType === 'touch') return;
      const pt = screenToStage(e.clientX, e.clientY);
      onMove(pt.x, pt.y, false);
    });

    // Native Mobile Touch Engine (100% compatible with iOS QQ WKWebView & Android QQ X5 WebView!)
    dom.stage.addEventListener(
      'touchstart',
      (e) => {
        Audio.resumeIfSuspended();
        const t = e.touches && e.touches[0];
        if (!t) return;
        const pt = screenToStage(t.clientX, t.clientY);
        onMove(pt.x, pt.y, true);
      },
      { passive: true }
    );
    dom.stage.addEventListener(
      'touchmove',
      (e) => {
        if (!active || isScarePlaying || dom.body.classList.contains('has-modal')) return;
        const t = e.touches && e.touches[0];
        if (!t) return;
        e.preventDefault();
        const pt = screenToStage(t.clientX, t.clientY);
        onMove(pt.x, pt.y, false);
        // Forgiving finger jitter tolerance during long-press No-clip (52px radius)
        if (holdTarget && holdOrigin && Math.hypot(pt.x - holdOrigin.x, pt.y - holdOrigin.y) > 52) {
          cancelHold();
          showSubtitle('手指滑离了感应区——请按住不放直至光环合拢。', 'whisper', 2600);
        }
      },
      { passive: false }
    );

    // Suppress mobile QQ long-press image menu; right-click toggles 365nm UV on desktop!
    dom.stage.addEventListener('contextmenu', (e) => {
      if (!active || isScarePlaying || dom.body.classList.contains('has-modal')) return;
      e.preventDefault();
      const isTouch = global.matchMedia && global.matchMedia('(pointer: coarse)').matches;
      if (!isTouch && state.hasFlashlight) {
        toggleUVMode();
      }
    });

    bindTap(dom.btnUVToggle, toggleUVMode);

    bindTap(dom.btnEnterLandscape, () => {
      try {
        Audio.init();
      } catch (_) {}
      softLandscape = true;
      if (state.scene !== 'entry_atrium') {
        state = freshState();
        saveState();
      }
      syncStageLayout();
      const { w, h } = getStageSize();
      mouse.x = w * 0.5;
      mouse.y = h * 0.5;
      beam.x = w * 0.5;
      beam.y = h * 0.5;
      enterExperience();
    });

    bindTap(dom.btnEnter, () => {
      try {
        Audio.init();
      } catch (_) {}
      softLandscape = false;
      if (state.scene !== 'entry_atrium') {
        state = freshState();
        saveState();
      }
      syncStageLayout();
      enterExperience();
    });

    bindTap(dom.btnResume, () => {
      try {
        Audio.init();
      } catch (_) {}
      syncStageLayout();
      enterExperience();
    });

    bindTap(dom.btnBack, () => {
      const s = SCENES[state.scene];
      if (s && s.backTo) goToScene(s.backTo);
    });

    bindTap(dom.btnAlmondQuick, () => {
      if (state.almondWater <= 0) return;
      state.almondWater -= 1;
      Audio.playAlmondWater();
      if (state.scene === 'level2' || state.scene === 'l2_valves') {
        state.l2Temp = Math.max(32.0, +(state.l2Temp - 3.5).toFixed(1));
      }
      updateAlmondButton();
      saveState();
      showSubtitle('喝下一瓶冰凉的 Object 1 杏仁水，干渴与躁动的心跳平稳了下来。', null, 3600);
    });

    bindTap(dom.btnMap, openMapModal);

    dom.btnRadioHint.addEventListener('click', () => {
      if (state.zoneStuckSec < 60) return;
      const curZone = SCENES[state.scene].zone;
      const msg = RADIO_HINTS[curZone] || RADIO_HINTS.frontrooms;
      Audio.playTerminalKey();
      dom.radioOutput.textContent = msg;
      dom.radioOutput.hidden = false;
      state.radioHintsUsed += 1;
      saveState();
    });

    dom.btnAudio.addEventListener('click', () => {
      const muted = Audio.toggleMute();
      dom.svgVolOn.hidden = muted;
      dom.svgVolOff.hidden = !muted;
      if (!muted) Audio.setLevel(state.scene);
    });

    dom.btnRespawn.addEventListener('click', () => {
      dom.deathScreen.hidden = true;
      dom.body.classList.remove('has-modal');
      isScarePlaying = false;
      const dest = pendingRespawnScene || 'level0';
      pendingRespawnScene = null;
      state.hubSeq = 0;
      l1Blackout = false;
      goToScene(dest, { code: 'RECOVERING SIGNAL...' });
    });

    dom.termForm.addEventListener('submit', (e) => {
      e.preventDefault();
      runTerminalCmd(dom.termInput.value);
      dom.termInput.value = '';
    });

    // Subtle glitch tell when hovering the deceptive "确认回家并结束" button!
    const fakeMetricsEl = dom.modalFakeEnd.querySelector('.fake-end-sheet__metrics');
    const origMetricsHTML = fakeMetricsEl ? fakeMetricsEl.innerHTML : '';
    dom.btnFakeBelieve.addEventListener('mouseenter', () => {
      if (fakeMetricsEl) {
        fakeMetricsEl.innerHTML =
          '<span style="color:#b8382c">声压监测 <strong>-6.2 dB // 异常</strong></span><span>外部网络 <strong>NO SIGNAL</strong></span><span style="color:#b8382c">站点标识 <strong>FALSE EXIT</strong></span>';
      }
    });
    dom.btnFakeBelieve.addEventListener('mouseleave', () => {
      if (fakeMetricsEl) fakeMetricsEl.innerHTML = origMetricsHTML;
    });

    dom.btnFakeBelieve.addEventListener('click', () => {
      dom.modalFakeEnd.hidden = true;
      state.endDeceptionCleared = true;
      triggerScareAndDeath('the_end', {
        respawn: 'level0',
        maliciousTag: '轻信「终末」假通关页面（被恶意拖回 Level 0）',
        title: '你真的以为那是前厅吗？',
        desc: '环境声压 -6.2 dB、外部网络断开、标识「THE END」——那是后室最著名的虚假结局陷阱！作为轻信假通关的惩罚，伪现实崩塌并将你直接丢回了 Level 0。',
      });
    });

    dom.btnFakeDoubt.addEventListener('click', () => {
      Audio.playDoorUnlock();
      state.endDeceptionCleared = true;
      state.endSawThrough = true;
      saveState();
      closeAllModals();
      showSubtitle('你识破了 -6.2 dB 的假通关界面。整座图书馆陷入了绝对死寂。', 'whisper', 4800);
    });

    dom.btnCopyDossier.addEventListener('click', () => {
      const badges = Array.from(dom.endBadges.querySelectorAll('.f-badge')).map((el) => el.textContent);
      const traps = state.maliciousTrapsHit.length ? state.maliciousTrapsHit.join(' / ') : '无（全部识破！）';
      const txt = [
        `【后室光圈探索恐怖闯关 · 硬核解谜与受惊战绩】`,
        `结局：${dom.endTitle.textContent}（${dom.endRank.textContent}）`,
        `耗时：${formatTime(state.elapsedSec)} | 总死亡：${state.deaths} 次 | 被吓：${state.scaresTriggered} 次 | 短波提示：${state.radioHintsUsed} 次`,
        `踩中的恶意陷阱：${traps}`,
        `解锁徽章：${badges.join(' · ')}`,
      ].join('\n');

      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard
          .writeText(txt)
          .then(() => {
            dom.btnCopyDossier.textContent = '已复制战绩！快发给朋友看';
            setTimeout(() => (dom.btnCopyDossier.textContent = '复制受惊与通关战绩发给朋友'), 2600);
          })
          .catch(() => global.prompt('复制以下战绩发给朋友：', txt));
      } else {
        global.prompt('复制以下战绩发给朋友：', txt);
      }
    });

    dom.btnStayPool.addEventListener('click', () => closeAllModals());
    dom.btnReplayFull.addEventListener('click', fullReset);
    dom.btnResetAll.addEventListener('click', fullReset);

    document.querySelectorAll('[data-close]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const target = $(btn.dataset.close);
        if (target) target.hidden = true;
        if (active) dom.body.classList.remove('has-modal');
      });
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (!dom.modalFakeEnd.hidden || !dom.deathScreen.hidden || isScarePlaying) return;
        closeAllModals();
        return;
      }
      if ((e.key === 'f' || e.key === 'F') && active && !isScarePlaying && !dom.body.classList.contains('has-modal')) {
        if (state.hasFlashlight) {
          e.preventDefault();
          toggleUVMode();
        }
      }
    });
  }

  function enterExperience() {
    active = true;
    dom.introCurtain.style.pointerEvents = 'none';
    dom.introCurtain.classList.add('is-dismissed');
    setTimeout(() => {
      if (active) dom.introCurtain.hidden = true;
    }, 650);
    dom.body.classList.remove('has-modal');
    renderScene();
    try {
      Audio.setLevel(state.scene);
    } catch (_) {}
    if (sessionTickId) clearInterval(sessionTickId);
    sessionTickId = setInterval(() => {
      if (!active || state.endingReached) return;
      state.elapsedSec += 1;
      if (!isScarePlaying && !dom.body.classList.contains('has-modal')) {
        state.zoneStuckSec += 1;
      }
    }, 1000);
    if (state.scene === 'entry_atrium') {
      const touchCopy =
        isPortraitViewport() || (global.matchMedia && global.matchMedia('(pointer: coarse)').matches)
          ? '欢迎来到 SOLSTICE 空间展馆。单指滑动光圈探索细节，按住异常缝隙可切出。'
          : '欢迎来到 SOLSTICE 空间展馆。移动鼠标以光学视野探索细节。';
      showSubtitle(touchCopy, 'whisper', 4800);
    }
  }

  function fullReset() {
    if (sceneTickId) clearInterval(sceneTickId);
    cancelHold();
    closeAllModals();
    isScarePlaying = false;
    l1Blackout = false;
    l0VoltageDip = false;
    l4LeftDoorVanished = false;
    dom.body.classList.remove('is-uv-mode', 'is-l0-dip');
    dom.atmoPatrolEdge.className = 'atmo-patrol-edge';
    state = freshState();
    try {
      global.localStorage.removeItem(STORAGE_KEY);
    } catch (_) {}
    renderScene();
    Audio.setUVMode(false);
    Audio.setLevel('entry_atrium');
    showSubtitle('空间已重置。你再次回到了午后安静的 SOLSTICE 展馆入口。', 'whisper', 4200);
  }

  /* ========================================================================
     19. Boot
     ======================================================================== */
  function boot() {
    try {
      dom.body.classList.add('has-modal');
      syncStageLayout();
      const { w, h } = getStageSize();
      mouse.x = w * 0.5;
      mouse.y = h * 0.5;
      beam.x = w * 0.5;
      beam.y = h * 0.5;
      bindEvents();
      startOpticalLoop();

      if (state.scene !== 'entry_atrium') {
        dom.btnResume.hidden = false;
        dom.btnResume.textContent = `继续上次探索（${SCENES[state.scene].title}）`;
      }

      renderScene();
      if (dom.introFoot) {
        dom.introFoot.textContent = 'EDITION IV · READY (V5 · GPU FAST) · 3D SPATIAL AUDIO';
      }
    } catch (err) {
      if (dom.introFoot) {
        dom.introFoot.textContent = '[BOOT ERR] ' + (err && err.message ? err.message : String(err));
      }
    }
  }

  boot();
})(window);
