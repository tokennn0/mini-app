/* ==========================================================================
   Lucky Wheel — Telegram Mini App
   Scripted funnel: spin #1 lands on "+1 Spin", spin #2 lands on the $2,500 bonus.
   ========================================================================== */
(() => {
  'use strict';

  /* ------------------------------------------------------------------ *
   * ✏️✏️✏️ RÉGLAGES DE LA ROUE ✏️✏️✏️
   * ------------------------------------------------------------------ */
  const CONFIG = {
    brandName: 'YOURBRAND',                 // ← nom affiché en haut à gauche
    claimUrl: 'https://winlordz.com/auth/register',    // ← le site ouvert par "Claim my bonus" (l'ancien LIEN_PRIX).
                                            //   Un lien https://t.me/... s'ouvre directement dans Telegram.
    bonusAmount: 2500,                      // ← montant du compteur (change aussi "$2,500" dans les textes plus bas)
    currency: '$',                          // ← symbole affiché devant le montant
    persist: true,                          // ← garde la progression : si on revient, la roue reste gagnée.
                                            //   La commande /reset du bot remet la roue à zéro.
    spinDurationMs: 5600,                   // ← durée d'un tour (en millisecondes)
    // Résultat de chaque tour, dans l'ordre (ids des cases ci-dessous) : 1er tour → +1 tour, 2e tour → jackpot
    script: ['spin', 'jackpot'],
  };
  // ✏️✏️✏️✏️✏️✏️✏️✏️✏️✏️✏️✏️✏️✏️✏️✏️✏️

  /* Segments, clockwise from the top. The +1 Spin sits right next to the
     jackpot so the first spin reads as a near miss. */
  const SEGMENTS = [
    { id: 'jackpot',  label: '$2,500',     kind: 'jackpot', halo: 'rgba(255,214,90,.85)',  symbol: 'moneybag',
      name: { en: '$2,500 Bonus', fr: 'Bonus 2 500 $' }, model: 'Loot Bag · Money Bag',
      tag: { cls: 'tag--gold', en: 'Jackpot', fr: 'Jackpot' },
      backdrop: ['#f7da86', '#b47a1c', '#6a4204'] },
    { id: 'spin',     label: '+1 SPIN',    kind: 'spin',    halo: 'rgba(140,255,190,.8)',  symbol: 'clover',
      name: { en: '+1 Free Spin', fr: '+1 Tour gratuit' }, model: 'Clover Pin · Kelly Green',
      tag: { cls: 'tag--green', en: 'Bonus', fr: 'Bonus' },
      backdrop: ['#8fe6a0', '#27864f', '#0d4a29'] },
    { id: 'lost1', label: 'LOST', kind: 'lost' },
    { id: 'pepe',     label: 'PLUSH PEPE', kind: 'nft', halo: 'rgba(120,230,150,.55)', symbol: 'heart',
      name: { en: 'Plush Pepe', fr: 'Plush Pepe' }, model: 'Emerald Plush',
      backdrop: ['#7fcf93', '#2a6c47', '#113b24'] },
    { id: 'lowrider', label: 'LOW RIDER',  kind: 'nft', halo: 'rgba(100,220,190,.5)',  symbol: 'lowrider',
      name: { en: 'Low Rider', fr: 'Low Rider' }, model: 'Green Deville',
      backdrop: ['#62cba8', '#1c6c58', '#0a3c30'] },
    { id: 'lost2', label: 'LOST', kind: 'lost' },
    { id: 'snoop',    label: 'SNOOP DOGG', kind: 'nft', halo: 'rgba(190,230,110,.5)',  symbol: 'crown',
      name: { en: 'Snoop Dogg', fr: 'Snoop Dogg' }, model: 'King Snoop',
      backdrop: ['#bcdc72', '#5a8728', '#2c470f'] },
    { id: 'westside', label: 'WESTSIDE',   kind: 'nft', halo: 'rgba(240,210,110,.5)',  symbol: 'westsidehand',
      name: { en: 'Westside Sign', fr: 'Westside Sign' }, model: 'Big Fan',
      backdrop: ['#e4cb74', '#8a7629', '#473a0b'] },
    { id: 'lost3', label: 'LOST', kind: 'lost' },
    { id: 'cap',      label: "DUROV'S CAP", kind: 'nft', halo: 'rgba(110,220,210,.5)', symbol: 'baseballcap',
      name: { en: "Durov's Cap", fr: "Durov's Cap" }, model: 'Jade',
      backdrop: ['#6fd3c3', '#1e7871', '#0a423e'] },
    { id: 'swag',     label: 'SWAG BAG',   kind: 'nft', halo: 'rgba(160,225,120,.5)',  symbol: 'cash',
      name: { en: 'Swag Bag', fr: 'Swag Bag' }, model: 'Cashback',
      backdrop: ['#a5d97f', '#3e7d35', '#1c4317'] },
    { id: 'lost4', label: 'LOST', kind: 'lost' },
  ];
  // Wheel order (clockwise from the top). Jackpot sits between a LOST and the +1 Spin.
  const ORDER = ['jackpot', 'spin', 'lost1', 'pepe', 'lowrider', 'lost2', 'snoop', 'westside', 'lost3', 'cap', 'swag', 'lost4'];
  SEGMENTS.sort((a, b) => ORDER.indexOf(a.id) - ORDER.indexOf(b.id));
  const PRIZES = SEGMENTS.filter((s) => s.kind !== 'lost');
  const N = SEGMENTS.length;
  const STEP = 360 / N;

  /* ------------------------------------------------------------------ *
   * i18n
   * ------------------------------------------------------------------ */
  const STR = {
    en: {
      chip: 'Welcome offer',
      title1: 'Spin the', title2: 'Lucky Wheel',
      subtitle: 'Your free spin is waiting. Land the jackpot to unlock your welcome bonus.',
      spinsLabel: 'spin', spinsLabelPlural: 'spins',
      spinCta: 'Spin for free', spinning: 'Good luck…', spinAgain: 'Use my extra spin',
      hint: 'Free to play · No deposit required',
      prizesTitle: 'In the wheel', prizesMeta: '8 rewards',
      footer: 'Illustrative visuals · Bonus T&Cs apply · 18+ · Play responsibly',
      bonusSpinBadge: '+1 free spin', bonusSpinTitle: 'Lucky Clover!',
      bonusSpinText: 'So close to the jackpot. The clover just gave you another free spin.',
      bonusSpinCta: 'Spin again',
      jackpotKicker: 'Jackpot', jackpotTitle: 'You hit the big one!',
      jackpotLabel: 'Welcome bonus unlocked',
      applied1Title: 'Applied automatically',
      applied1Text: 'Your bonus is attached to this link and credited when you register.',
      applied2Title: 'No promo code needed',
      applied2Text: 'Create your account and the bonus will be waiting for you.',
      claimCta: 'Claim my bonus', claimMain: 'Claim my $2,500 bonus', lost: 'LOST',
    },
    fr: {
      chip: 'Offre de bienvenue',
      title1: 'Tourne la', title2: 'Roue de la chance',
      subtitle: 'Ton tour gratuit t’attend. Décroche le jackpot pour débloquer ton bonus de bienvenue.',
      spinsLabel: 'tour', spinsLabelPlural: 'tours',
      spinCta: 'Tourner gratuitement', spinning: 'Bonne chance…', spinAgain: 'Utiliser mon tour bonus',
      hint: 'Gratuit · Aucun dépôt requis',
      prizesTitle: 'Dans la roue', prizesMeta: '8 récompenses',
      footer: 'Visuels illustratifs · Bonus soumis à conditions · 18+',
      bonusSpinBadge: '+1 tour gratuit', bonusSpinTitle: 'Trèfle chanceux !',
      bonusSpinText: 'Le jackpot n’était pas loin. Le trèfle t’offre un tour gratuit de plus.',
      bonusSpinCta: 'Retenter ma chance',
      jackpotKicker: 'Jackpot', jackpotTitle: 'Tu as décroché le gros lot !',
      jackpotLabel: 'Bonus de bienvenue débloqué',
      applied1Title: 'Appliqué automatiquement',
      applied1Text: 'Ton bonus est lié à ce lien et crédité dès ton inscription.',
      applied2Title: 'Aucun code promo',
      applied2Text: 'Crée ton compte, ton bonus t’attendra directement.',
      claimCta: 'Récupérer mon bonus', claimMain: 'Récupérer mes 2 500 $', lost: 'PERDU',
    },
  };

  /* ------------------------------------------------------------------ *
   * Telegram WebApp
   * ------------------------------------------------------------------ */
  const tg = window.Telegram && window.Telegram.WebApp && window.Telegram.WebApp.initData !== undefined ? window.Telegram.WebApp : null;
  const inTelegram = !!(tg && tg.platform && tg.platform !== 'unknown');
  if (tg) {
    try {
      tg.ready();
      tg.expand();
      if (tg.isVersionAtLeast && tg.isVersionAtLeast('6.1')) {
        tg.setHeaderColor('#03110a');
        tg.setBackgroundColor('#020b06');
      }
      if (tg.isVersionAtLeast && tg.isVersionAtLeast('7.7')) tg.disableVerticalSwipes();
      if (tg.isVersionAtLeast && tg.isVersionAtLeast('7.10')) tg.setBottomBarColor && tg.setBottomBarColor('#020b06');
    } catch (_) { /* older clients */ }
  }
  const haptic = {
    ok: () => !!(inTelegram && tg.HapticFeedback && tg.isVersionAtLeast && tg.isVersionAtLeast('6.1')),
    impact(s = 'light') { if (this.ok()) try { tg.HapticFeedback.impactOccurred(s); } catch (_) {} else if (navigator.vibrate) navigator.vibrate(s === 'heavy' ? 30 : 8); },
    select() { if (this.ok()) try { tg.HapticFeedback.selectionChanged(); } catch (_) {} },
    // One "click" per segment crossing while the wheel spins
    tick() {
      if (this.ok()) { try { tg.HapticFeedback.impactOccurred('light'); } catch (_) {} return; }
      if (navigator.vibrate) { navigator.vibrate(6); return; }
      iosHaptic();
    },
    notify(t = 'success') { if (this.ok()) try { tg.HapticFeedback.notificationOccurred(t); } catch (_) {} else if (navigator.vibrate) navigator.vibrate([20, 40, 20]); },
  };

  // iOS Safari (18+) has no Vibration API, but toggling a native <input switch> produces a haptic tick.
  let iosSwitchLabel = null;
  function iosHaptic() {
    if (!/iPhone|iPad|iPod/.test(navigator.userAgent)) return;
    if (!iosSwitchLabel) {
      iosSwitchLabel = document.createElement('label');
      iosSwitchLabel.setAttribute('aria-hidden', 'true');
      iosSwitchLabel.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0;pointer-events:none';
      const inp = document.createElement('input');
      inp.type = 'checkbox'; inp.setAttribute('switch', '');
      iosSwitchLabel.appendChild(inp);
      document.body.appendChild(iosSwitchLabel);
    }
    try { iosSwitchLabel.click(); } catch (_) {}
  }

  const langCode = ((tg && tg.initDataUnsafe && tg.initDataUnsafe.user && tg.initDataUnsafe.user.language_code) || navigator.language || 'en').slice(0, 2);
  const LANG = STR[langCode] ? langCode : 'en';
  const T = STR[LANG];
  document.documentElement.lang = LANG;

  /* ------------------------------------------------------------------ *
   * Helpers
   * ------------------------------------------------------------------ */
  const $ = (s, r = document) => r.querySelector(s);
  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const fmt = (n) => Math.round(n).toLocaleString(LANG === 'fr' ? 'fr-FR' : 'en-US').replace(/ | /g, ' ');
  const SVGNS = 'http://www.w3.org/2000/svg';
  // Mémoire du téléphone : elle peut être bloquée (ex. Telegram Web), dans ce cas on continue sans planter
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch (_) { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (_) {} },
    remove(k) { try { localStorage.removeItem(k); } catch (_) {} },
  };

  /* ------------------------------------------------------------------ *
   * Lottie (Telegram .tgs converted to JSON). Falls back to WebP.
   * ------------------------------------------------------------------ */
  const lottieCache = {};
  function loadLottieData(id) {
    if (!lottieCache[id]) {
      lottieCache[id] = fetch(`assets/lottie/${id}.json`).then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); });
    }
    return lottieCache[id];
  }
  const clone = (o) => (typeof structuredClone === 'function' ? structuredClone(o) : JSON.parse(JSON.stringify(o)));

  /** Mounts an animated gift in `container`. Returns a handle {play, stop, anim}. */
  function mountGift(container, id, { autoplay = false, loop = true, frame = 0 } = {}) {
    const img = el('img');
    img.src = `assets/nft/${id}.webp`;
    img.alt = '';
    img.decoding = 'async';
    container.appendChild(img);
    const handle = { anim: null, play() { this.anim && this.anim.play(); }, stop() { this.anim && this.anim.goToAndStop(frame, true); } };
    if (!window.lottie) return handle;
    loadLottieData(id).then((data) => {
      const holder = el('div');
      const anim = window.lottie.loadAnimation({
        container: holder, renderer: 'svg', loop, autoplay, animationData: clone(data),
        rendererSettings: { preserveAspectRatio: 'xMidYMid meet', progressiveLoad: true },
      });
      anim.addEventListener('DOMLoaded', () => {
        if (!autoplay) anim.goToAndStop(frame, true);
        img.replaceWith(holder);
      });
      handle.anim = anim;
    }).catch(() => { /* keep the WebP fallback (e.g. opened from file://) */ });
    return handle;
  }

  /* ------------------------------------------------------------------ *
   * Sound (WebAudio, synthesized — no files)
   * ------------------------------------------------------------------ */
  const sound = {
    ctx: null,
    muted: store.get('lw_muted') === '1',
    ensure() {
      if (this.muted) return null;
      if (!this.ctx) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return null; this.ctx = new C(); }
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return this.ctx;
    },
    tone(freq, t0, dur, { type = 'sine', gain = 0.12, slide = 0 } = {}) {
      const c = this.ensure(); if (!c) return;
      const o = c.createOscillator(), g = c.createGain();
      o.type = type; o.frequency.setValueAtTime(freq, c.currentTime + t0);
      if (slide) o.frequency.exponentialRampToValueAtTime(freq * slide, c.currentTime + t0 + dur);
      g.gain.setValueAtTime(0.0001, c.currentTime + t0);
      g.gain.exponentialRampToValueAtTime(gain, c.currentTime + t0 + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + t0 + dur);
      o.connect(g).connect(c.destination); o.start(c.currentTime + t0); o.stop(c.currentTime + t0 + dur + 0.02);
    },
    tick() { this.tone(1800, 0, 0.035, { type: 'triangle', gain: 0.05 }); },
    start() { this.tone(220, 0, 0.35, { type: 'sawtooth', gain: 0.03, slide: 3 }); },
    bonus() { [660, 880, 1320].forEach((f, i) => this.tone(f, i * 0.09, 0.3, { type: 'triangle', gain: 0.08 })); },
    jackpot() {
      [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => this.tone(f, i * 0.08, 0.6, { type: 'triangle', gain: 0.07 }));
      [1047, 1319, 1568].forEach((f) => this.tone(f, 0.6, 1.4, { type: 'sine', gain: 0.05 }));
    },
    coin() { this.tone(1900 + Math.random() * 500, 0, 0.06, { type: 'square', gain: 0.018 }); },
  };

  /* ------------------------------------------------------------------ *
   * State
   * ------------------------------------------------------------------ */
  // RACCORDEMENT BOT : la commande /reset ouvre la roue avec "?reset=1" → on efface la progression
  if (/[?&]reset\b/.test(location.search)) store.remove('lw_step');
  let step = CONFIG.persist ? parseInt(store.get('lw_step') || '0', 10) || 0 : 0;
  const saveStep = () => { if (CONFIG.persist) store.set('lw_step', String(step)); };
  const won = () => step >= CONFIG.script.length;
  let spinning = false;
  let rotation = 0;

  /* ------------------------------------------------------------------ *
   * Static texts
   * ------------------------------------------------------------------ */
  document.querySelectorAll('[data-i18n]').forEach((n) => { const k = n.dataset.i18n; if (T[k]) n.textContent = T[k]; });
  document.querySelectorAll('[data-brand]').forEach((n) => { n.textContent = CONFIG.brandName; });
  $('#winAmount').textContent = '0';
  $('.win__amount .cur').textContent = CONFIG.currency;

  /* ------------------------------------------------------------------ *
   * Title sparkles (kept sparse on purpose)
   * ------------------------------------------------------------------ */
  (() => {
    const fx = $('#titleFx'); if (!fx) return;
    const STAR = '<svg viewBox="0 0 24 24"><path d="M12 0c.6 6.2 5.8 11.4 12 12-6.2.6-11.4 5.8-12 12-.6-6.2-5.8-11.4-12-12C6.2 11.4 11.4 6.2 12 0Z" fill="currentColor"/></svg>';
    const COLORS = ['#fff6cf', '#9dffc6', '#ffe17a', '#3dff95'];
    // Positions around the text edges (percent of the wrapper), avoiding the middle of the words
    const SPOTS = [[2, 20], [8, 85], [24, 4], [38, 96], [55, 2], [68, 92], [84, 8], [96, 70], [99, 25], [46, 50]];
    SPOTS.forEach(([x, y], i) => {
      const star = i % 3 !== 2;
      const sp = el('span', `spark${star ? '' : ' spark--dot'}`, star ? STAR : '');
      sp.style.left = `${x}%`; sp.style.top = `${y}%`;
      sp.style.setProperty('--s', `${star ? 7 + Math.random() * 6 : 2.5 + Math.random() * 2}px`);
      sp.style.setProperty('--c', COLORS[i % COLORS.length]);
      sp.style.setProperty('--d', `${2.6 + Math.random() * 2.2}s`);
      sp.style.setProperty('--delay', `${(i * 0.53) % 3.2}s`);
      fx.appendChild(sp);
    });
  })();

  /* ------------------------------------------------------------------ *
   * Build wheel
   * ------------------------------------------------------------------ */
  const wheel = $('#wheel'), wheelWrap = $('#wheelWrap'), svg = $('#wheelSvg'), items = $('#wheelItems');
  const C = 200, R = 192;
  const pt = (a, r) => [C + r * Math.sin((a * Math.PI) / 180), C - r * Math.cos((a * Math.PI) / 180)];
  const wedge = (a0, a1, r) => { const [x0, y0] = pt(a0, r), [x1, y1] = pt(a1, r); return `M${C},${C} L${x0},${y0} A${r},${r} 0 0 1 ${x1},${y1} Z`; };

  svg.innerHTML = `
    <defs>
      <radialGradient id="gA" cx="200" cy="200" r="192" gradientUnits="userSpaceOnUse">
        <stop offset=".18" stop-color="#03150c"/><stop offset=".7" stop-color="#0b3a23"/><stop offset="1" stop-color="#14603a"/>
      </radialGradient>
      <radialGradient id="gB" cx="200" cy="200" r="192" gradientUnits="userSpaceOnUse">
        <stop offset=".18" stop-color="#020f08"/><stop offset=".7" stop-color="#072818"/><stop offset="1" stop-color="#0d4429"/>
      </radialGradient>
      <radialGradient id="gJ" cx="200" cy="200" r="192" gradientUnits="userSpaceOnUse">
        <stop offset=".18" stop-color="#2a1a00"/><stop offset=".55" stop-color="#8a5c06"/><stop offset=".85" stop-color="#e3a91f"/><stop offset="1" stop-color="#ffe28a"/>
      </radialGradient>
      <radialGradient id="gS" cx="200" cy="200" r="192" gradientUnits="userSpaceOnUse">
        <stop offset=".18" stop-color="#02180c"/><stop offset=".6" stop-color="#0d7a40"/><stop offset=".9" stop-color="#2fe47c"/><stop offset="1" stop-color="#9dffc6"/>
      </radialGradient>
      <radialGradient id="gL" cx="200" cy="200" r="192" gradientUnits="userSpaceOnUse">
        <stop offset=".18" stop-color="#1a0204"/><stop offset=".6" stop-color="#7a0d18"/><stop offset=".9" stop-color="#d8283a"/><stop offset="1" stop-color="#ff6b78"/>
      </radialGradient>
      <linearGradient id="gSep" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#ffe9a0"/><stop offset="1" stop-color="#b9850f"/>
      </linearGradient>
      <linearGradient id="gGloss" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#fff" stop-opacity=".12"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/>
      </linearGradient>
    </defs>`;

  const segLayer = document.createElementNS(SVGNS, 'g');
  const hiLayer = document.createElementNS(SVGNS, 'g');
  const sepLayer = document.createElementNS(SVGNS, 'g');
  SEGMENTS.forEach((s, i) => {
    const a = i * STEP, a0 = a - STEP / 2, a1 = a + STEP / 2;
    const p = document.createElementNS(SVGNS, 'path');
    p.setAttribute('d', wedge(a0, a1, R));
    p.setAttribute('fill', s.kind === 'jackpot' ? 'url(#gJ)' : s.kind === 'spin' ? 'url(#gS)' : s.kind === 'lost' ? 'url(#gL)' : (i % 2 ? 'url(#gB)' : 'url(#gA)'));
    segLayer.appendChild(p);

    const h = document.createElementNS(SVGNS, 'path');
    h.setAttribute('d', wedge(a0, a1, R));
    h.setAttribute('class', 'seg-hi');
    h.dataset.id = s.id;
    h.setAttribute('fill', '#fff');
    h.setAttribute('opacity', '0');
    hiLayer.appendChild(h);

    const [x, y] = pt(a0, R);
    const l = document.createElementNS(SVGNS, 'line');
    l.setAttribute('x1', C); l.setAttribute('y1', C); l.setAttribute('x2', x); l.setAttribute('y2', y);
    l.setAttribute('stroke', 'url(#gSep)'); l.setAttribute('stroke-width', '2.2'); l.setAttribute('stroke-linecap', 'round');
    sepLayer.appendChild(l);

    const [dx, dy] = pt(a0, R - 9);
    const d = document.createElementNS(SVGNS, 'circle');
    d.setAttribute('cx', dx); d.setAttribute('cy', dy); d.setAttribute('r', '3.2'); d.setAttribute('fill', '#ffe9a0');
    sepLayer.appendChild(d);
  });
  svg.append(segLayer, hiLayer, sepLayer);
  svg.insertAdjacentHTML('beforeend', `
    <circle cx="200" cy="200" r="${R}" fill="none" stroke="#ffe9a0" stroke-opacity=".55" stroke-width="2"/>
    <circle cx="200" cy="200" r="${R - 1}" fill="url(#gGloss)"/>
    <circle cx="200" cy="200" r="58" fill="#020c06" stroke="#ffe9a0" stroke-opacity=".35" stroke-width="1.5"/>`);

  const wheelGifts = {};
  SEGMENTS.forEach((s, i) => {
    const it = el('div', `seg-item seg-item--${s.kind}`);
    it.dataset.id = s.id;
    it.style.transform = `rotate(${i * STEP}deg)`;
    const inner = el('div', 'seg-item__inner');
    inner.style.transform = 'translate(-50%, calc(var(--wheel) * -0.452))';
    const lab = el('div', 'seg-item__label'); lab.textContent = s.kind === 'lost' ? T.lost : s.label;
    const model = el('div', 'seg-item__model');
    inner.append(lab, model); it.appendChild(inner); items.appendChild(it);
    if (s.kind === 'lost') {
      model.classList.add('seg-item__model--lost');
      model.style.setProperty('--halo', 'rgba(255,60,80,.45)');
      model.style.transform = `rotate(${-i * STEP}deg)`;
      model.innerHTML = '<svg viewBox="0 0 48 48" aria-hidden="true"><defs><linearGradient id="lx" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff8a94"/><stop offset="1" stop-color="#b3101f"/></linearGradient></defs><circle cx="24" cy="24" r="20" fill="url(#lx)" stroke="#3a0006" stroke-width="2"/><circle cx="24" cy="24" r="16.5" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="1.5"/><path d="m17 17 14 14m0-14L17 31" stroke="#fff" stroke-width="4.2" stroke-linecap="round"/></svg>';
    } else {
      model.style.setProperty('--halo', s.halo);
      wheelGifts[s.id] = mountGift(model, s.id, { autoplay: false, loop: true });
    }
  });

  // Rim bulbs
  const rim = $('#rim');
  const BULBS = 24;
  for (let i = 0; i < BULBS; i++) {
    const b = el('span', 'bulb');
    const a = (i / BULBS) * 360 + STEP / 2 / 3;
    b.style.transform = `rotate(${a}deg) translateY(calc(var(--wheel) * -0.5 - var(--wheel) * 0.022))`;
    rim.appendChild(b);
  }

  /* ------------------------------------------------------------------ *
   * Prize rail (Fragment-style NFT cards)
   * ------------------------------------------------------------------ */
  function buildPattern(container, symbol) {
    // Concentric rings like Telegram collectible backdrops
    const rings = [
      { r: 31, n: 6, size: 9, op: 0.42, off: 0 },
      { r: 43, n: 10, size: 8, op: 0.3, off: 18 },
      { r: 56, n: 14, size: 7, op: 0.2, off: 7 },
    ];
    container.style.setProperty('--sym', `url(assets/symbols/${symbol}.webp)`);
    rings.forEach((g) => {
      for (let k = 0; k < g.n; k++) {
        const a = ((k / g.n) * 360 + g.off) * Math.PI / 180;
        const i = el('i');
        i.style.left = `${50 + g.r * Math.sin(a)}%`;
        i.style.top = `${50 - g.r * Math.cos(a)}%`;
        i.style.width = `${g.size}%`;
        i.style.opacity = g.op;
        container.appendChild(i);
      }
    });
  }
  function styleBackdrop(card, s) {
    card.style.setProperty('--c-center', s.backdrop[0]);
    card.style.setProperty('--c-edge', s.backdrop[1]);
    card.style.setProperty('--c-pattern', s.backdrop[2]);
  }

  const rail = $('#prizeRail');
  const track = el('div', 'prize-track');
  rail.appendChild(track);
  [...PRIZES, ...PRIZES].forEach((s, n) => {
    const card = el('div', `prize${s.kind === 'jackpot' ? ' prize--jackpot' : ''}`);
    if (n >= PRIZES.length) card.setAttribute('aria-hidden', 'true');
    const nft = el('div', 'nft-card'); styleBackdrop(nft, s);
    const pat = el('div', 'nft-card__pattern'); buildPattern(pat, s.symbol);
    const mdl = el('div', 'nft-card__model');
    const img = el('img'); img.src = `assets/nft/${s.id}.webp`; img.alt = ''; img.decoding = 'async';
    mdl.appendChild(img);
    nft.append(pat, mdl);
    const meta = el('div', 'prize__meta');
    meta.innerHTML = '<div class="prize__name"></div><div class="prize__sub"></div>';
    meta.querySelector('.prize__name').textContent = s.name[LANG];
    meta.querySelector('.prize__sub').textContent = s.tag ? s.tag[LANG] : s.model;
    card.append(nft, meta);
    track.appendChild(card);
  });
  rail.addEventListener('pointerdown', () => rail.classList.add('paused'));
  ['pointerup', 'pointercancel', 'pointerleave'].forEach((e) => rail.addEventListener(e, () => rail.classList.remove('paused')));

  /* ------------------------------------------------------------------ *
   * Fit everything in one screen: the wheel takes the space that is left
   * ------------------------------------------------------------------ */
  const stage = document.querySelector('.stage');
  function fitWheel() {
    const r = stage.getBoundingClientRect();
    // Wheel needs ~1.2x its diameter vertically (pointer above + rim below)
    const w = Math.max(200, Math.min(r.width * 0.86, 380, (r.height - 6) / 1.2));
    document.documentElement.style.setProperty('--wheel', `${Math.floor(w)}px`);
  }
  if (window.ResizeObserver) new ResizeObserver(fitWheel).observe(stage);
  window.addEventListener('resize', fitWheel);
  if (tg && tg.onEvent) try { tg.onEvent('viewportChanged', fitWheel); } catch (_) {}
  fitWheel();

  /* ------------------------------------------------------------------ *
   * UI state
   * ------------------------------------------------------------------ */
  const spinBtn = $('#spinBtn'), spinBtnLabel = $('#spinBtnLabel'), hubBtn = $('#hubBtn');
  const spinsCount = $('#spinsCount'), spinsPill = $('#spinsPill');
  const spinsLabel = spinsPill.querySelector('[data-i18n="spinsLabel"]');

  function renderUI() {
    const left = won() ? 0 : 1;
    spinsCount.textContent = left;
    spinsLabel.textContent = left === 1 ? T.spinsLabel : T.spinsLabelPlural;
    if (won()) {
      spinBtn.className = 'btn btn--gold';
      spinBtnLabel.innerHTML = `<span></span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h13m-5-6 6 6-6 6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
      spinBtnLabel.firstChild.textContent = T.claimMain;
      $('#ctaHint span').textContent = T.applied1Title;
    } else {
      spinBtn.className = 'btn btn--primary';
      spinBtnLabel.textContent = step > 0 ? T.spinAgain : T.spinCta;
    }
    spinBtn.disabled = spinning;
    hubBtn.disabled = spinning || won();
  }

  /* ------------------------------------------------------------------ *
   * Spin
   * ------------------------------------------------------------------ */
  const pointer = $('#pointer');
  const easeOut = (t) => 1 - Math.pow(1 - t, 4);

  function animateRotation(from, to, duration, onFrame) {
    return new Promise((resolve) => {
      const t0 = performance.now();
      const frame = (now) => {
        const t = Math.min(1, (now - t0) / duration);
        const v = from + (to - from) * easeOut(t);
        onFrame(v);
        if (t < 1) requestAnimationFrame(frame); else resolve();
      };
      requestAnimationFrame(frame);
    });
  }

  let lastIdx = 0;
  function applyRotation(v) {
    wheel.style.transform = `rotate(${v}deg)`;
    const idx = ((Math.round(-v / STEP) % N) + N) % N;
    // Tick on every separator crossing
    const sepIdx = Math.floor((v + STEP / 2) / STEP);
    if (sepIdx !== lastIdx) {
      lastIdx = sepIdx;
      pointer.classList.remove('tick'); void pointer.offsetWidth; pointer.classList.add('tick');
      sound.tick();
      haptic.tick();
    }
    return idx;
  }

  async function spin() {
    if (spinning) return;
    if (won()) { openWin(true); return; }
    spinning = true;
    renderUI();
    spinBtnLabel.textContent = T.spinning;
    wheelWrap.classList.remove('landed');
    wheelWrap.classList.add('spinning');
    document.querySelectorAll('.seg-item.is-win').forEach((n) => n.classList.remove('is-win'));
    document.querySelectorAll('.seg-hi').forEach((n) => n.setAttribute('opacity', '0'));
    sound.start();
    haptic.impact('medium');

    const targetId = CONFIG.script[Math.min(step, CONFIG.script.length - 1)];
    const idx = SEGMENTS.findIndex((s) => s.id === targetId);
    const jitter = (Math.random() * 2 - 1) * STEP * 0.28;
    const desired = (((-idx * STEP + jitter) % 360) + 360) % 360;
    const current = ((rotation % 360) + 360) % 360;
    let delta = desired - current; if (delta < 0) delta += 360;
    const target = rotation + 360 * 6 + delta;

    lastIdx = Math.floor((rotation + STEP / 2) / STEP);
    await animateRotation(rotation, target, CONFIG.spinDurationMs, applyRotation);
    rotation = target;

    wheelWrap.classList.remove('spinning');
    wheelWrap.classList.add('landed');
    const item = items.querySelector(`.seg-item[data-id="${targetId}"]`);
    item && item.classList.add('is-win');
    const hi = hiLayer.querySelector(`[data-id="${targetId}"]`);
    if (hi) flashWedge(hi);
    const g = wheelGifts[targetId]; g && g.play();
    haptic.impact('heavy');

    step += 1;
    saveStep();
    await sleep(700);
    spinning = false;

    if (targetId === 'jackpot') openWin();
    else openSheet();
    renderUI();
  }

  function flashWedge(path) {
    let n = 0;
    const iv = setInterval(() => {
      path.setAttribute('opacity', n % 2 ? '0' : '0.22');
      if (++n > 7) { clearInterval(iv); path.setAttribute('opacity', '0.1'); }
    }, 130);
  }

  /* ------------------------------------------------------------------ *
   * Bottom sheet — extra spin
   * ------------------------------------------------------------------ */
  const sheet = $('#sheet'), sheetBackdrop = $('#sheetBackdrop');
  const spinSeg = SEGMENTS.find((s) => s.id === 'spin');
  const sheetCard = $('#sheetCard');
  styleBackdrop(sheetCard, spinSeg);
  buildPattern(sheetCard.querySelector('.nft-card__pattern'), spinSeg.symbol);
  const sheetGift = mountGift($('#sheetModel'), 'spin', { autoplay: false, loop: true });

  function openSheet() {
    sheet.classList.add('open'); sheetBackdrop.classList.add('open');
    sound.bonus(); haptic.notify('success');
    if (sheetGift.anim) sheetGift.anim.play();
    spinsPill.classList.remove('bump'); void spinsPill.offsetWidth; spinsPill.classList.add('bump');
  }
  function closeSheet() {
    sheet.classList.remove('open'); sheetBackdrop.classList.remove('open');
    if (sheetGift.anim) sheetGift.anim.pause();
  }
  $('#sheetBtn').addEventListener('click', async () => { haptic.impact('light'); closeSheet(); await sleep(380); spin(); });
  sheetBackdrop.addEventListener('click', closeSheet);

  /* ------------------------------------------------------------------ *
   * Jackpot overlay
   * ------------------------------------------------------------------ */
  const win = $('#win'), winAmount = $('#winAmount'), amountBox = winAmount.parentElement;
  const winGift = mountGift($('#winModel'), 'jackpot', { autoplay: false, loop: true });

  // Orbiting sparkles
  const orbit = win.querySelector('.win__orbit');
  [...orbit.children].forEach((d, i) => {
    d.style.transform = `rotate(${i * 60}deg) translateY(calc(min(58vw, 240px, 28vh) * -0.47))`;
    d.style.opacity = i % 2 ? '.6' : '1';
  });

  async function openWin(instant = false) {
    win.classList.add('open');
    if (tg && inTelegram && tg.isVersionAtLeast && tg.isVersionAtLeast('6.1')) try { tg.setHeaderColor('#0b3a21'); } catch (_) {}
    if (winGift.anim) winGift.anim.play();
    haptic.notify('success');
    sound.jackpot();
    confetti.burst();
    if (instant) {
      winAmount.textContent = fmt(CONFIG.bonusAmount);
      win.classList.add('reveal');
      return;
    }
    await sleep(500);
    await countUp(CONFIG.bonusAmount, 1900);
    amountBox.classList.add('done');
    haptic.impact('heavy');
    confetti.burst(0.6);
    win.classList.add('reveal');
  }

  function countUp(to, dur) {
    return new Promise((resolve) => {
      const t0 = performance.now(); let lastBuzz = 0;
      const ease = (t) => (t === 1 ? 1 : 1 - Math.pow(2, -10 * t));
      const f = (now) => {
        const t = Math.min(1, (now - t0) / dur);
        winAmount.textContent = fmt(to * ease(t));
        if (now - lastBuzz > 70 && t < 0.9) { lastBuzz = now; haptic.select(); sound.coin(); }
        if (t < 1) requestAnimationFrame(f); else resolve();
      };
      requestAnimationFrame(f);
    });
  }

  function claim() {
    haptic.impact('medium');
    const url = CONFIG.claimUrl;
    if (inTelegram) {
      try {
        // Lien Telegram (canal, groupe, autre bot…) : il s'ouvre dans Telegram, comme avec l'ancienne roue
        if (/^https:\/\/t\.me\//i.test(url) && tg.openTelegramLink) { tg.openTelegramLink(url); return; }
        if (tg.openLink) { tg.openLink(url); return; }
      } catch (_) {}
    }
    window.location.href = url;
  }
  $('#claimBtn').addEventListener('click', claim);

  /* ------------------------------------------------------------------ *
   * Confetti + coin rain (canvas)
   * ------------------------------------------------------------------ */
  const confetti = (() => {
    const cv = $('#confetti'), cx = cv.getContext('2d');
    let W = 0, H = 0, dpr = 1, parts = [], raf = 0;
    const COLORS = ['#3dff95', '#9dffc6', '#16c46a', '#ffd24d', '#fff1a8', '#ffffff', '#f2b322'];
    const sprites = [];
    ['coin', 'moneybag', 'cash', 'clover', 'diamond'].forEach((name, i) => {
      const im = new Image();
      im.onload = () => {
        const c = document.createElement('canvas'); c.width = c.height = 64;
        const g = c.getContext('2d');
        g.drawImage(im, 0, 0, 64, 64);
        g.globalCompositeOperation = 'source-in';
        const grd = g.createLinearGradient(0, 0, 0, 64);
        if (name === 'clover') { grd.addColorStop(0, '#b8ffd6'); grd.addColorStop(1, '#16c46a'); }
        else { grd.addColorStop(0, '#fff3b8'); grd.addColorStop(.5, '#ffcf3d'); grd.addColorStop(1, '#c98a0b'); }
        g.fillStyle = grd; g.fillRect(0, 0, 64, 64);
        sprites.push(c);
      };
      im.src = `assets/symbols/${name}.webp`;
    });
    function resize() {
      dpr = Math.min(2, window.devicePixelRatio || 1);
      W = cv.clientWidth; H = cv.clientHeight;
      cv.width = W * dpr; cv.height = H * dpr; cx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    window.addEventListener('resize', resize);
    function spawn(n, fromCenter) {
      for (let i = 0; i < n; i++) {
        const sprite = sprites.length && Math.random() < 0.28 ? sprites[(Math.random() * sprites.length) | 0] : null;
        const a = Math.random() * Math.PI * 2, sp = 6 + Math.random() * 10;
        parts.push({
          x: fromCenter ? W / 2 : Math.random() * W,
          y: fromCenter ? H * 0.3 : -20 - Math.random() * H * 0.4,
          vx: fromCenter ? Math.cos(a) * sp : (Math.random() - 0.5) * 2,
          vy: fromCenter ? Math.sin(a) * sp - 4 : 2 + Math.random() * 3,
          w: 6 + Math.random() * 7, h: 9 + Math.random() * 9,
          r: Math.random() * Math.PI, vr: (Math.random() - 0.5) * 0.3,
          flip: Math.random() * Math.PI, vf: 0.08 + Math.random() * 0.12,
          color: COLORS[(Math.random() * COLORS.length) | 0],
          sprite, size: 18 + Math.random() * 16,
          life: 0, max: 260 + Math.random() * 140,
        });
      }
    }
    function loop() {
      cx.clearRect(0, 0, W, H);
      parts = parts.filter((p) => p.life < p.max && p.y < H + 60);
      for (const p of parts) {
        p.life++;
        p.vx *= 0.985; p.vy = p.vy * 0.985 + 0.22;
        p.x += p.vx + Math.sin(p.life * 0.05) * 0.4; p.y += p.vy;
        p.r += p.vr; p.flip += p.vf;
        const fade = Math.min(1, (p.max - p.life) / 40);
        cx.save(); cx.globalAlpha = fade; cx.translate(p.x, p.y); cx.rotate(p.r);
        if (p.sprite) {
          cx.scale(Math.abs(Math.cos(p.flip)) * 0.6 + 0.4, 1);
          cx.drawImage(p.sprite, -p.size / 2, -p.size / 2, p.size, p.size);
        } else {
          cx.scale(1, Math.cos(p.flip));
          cx.fillStyle = p.color; cx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        }
        cx.restore();
      }
      if (parts.length) raf = requestAnimationFrame(loop); else raf = 0;
    }
    return {
      burst(scale = 1) {
        resize();
        spawn(Math.round(140 * scale), true);
        let n = 0;
        const rain = setInterval(() => { spawn(Math.round(8 * scale), false); if (++n > 30) clearInterval(rain); }, 120);
        if (!raf) raf = requestAnimationFrame(loop);
      },
    };
  })();

  /* ------------------------------------------------------------------ *
   * Events
   * ------------------------------------------------------------------ */
  spinBtn.addEventListener('click', () => { haptic.impact('light'); if (won()) { openWin(true); } else spin(); });
  hubBtn.addEventListener('click', () => { if (!won()) spin(); });

  const soundBtn = $('#soundBtn');
  soundBtn.classList.toggle('muted', sound.muted);
  soundBtn.addEventListener('click', () => {
    sound.muted = !sound.muted;
    store.set('lw_muted', sound.muted ? '1' : '0');
    soundBtn.classList.toggle('muted', sound.muted);
    haptic.select();
  });

  // Telegram back button closes overlays
  if (inTelegram && tg.BackButton && tg.isVersionAtLeast && tg.isVersionAtLeast('6.1')) {
    const obs = new MutationObserver(() => {
      const open = sheet.classList.contains('open');
      open ? tg.BackButton.show() : tg.BackButton.hide();
    });
    obs.observe(sheet, { attributes: true, attributeFilter: ['class'] });
    tg.BackButton.onClick(closeSheet);
  }

  // Initial position: slightly offset so the jackpot is not exactly under the pointer
  rotation = -STEP * 0.5 - 8;
  wheel.style.transform = `rotate(${rotation}deg)`;
  renderUI();
  if (won()) {
    const it = items.querySelector('.seg-item[data-id="jackpot"]');
    rotation = 0; wheel.style.transform = 'rotate(0deg)';
    it && it.classList.add('is-win');
    wheelWrap.classList.add('landed');
  }
})();
