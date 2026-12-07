/* ==========================================================================
   Lucky Wheel — Telegram Mini App
   Scripted funnel: spin #1 lands on "+1 Spin", spin #2 lands on the $2,500 bonus.
   ========================================================================== */
(() => {
  'use strict';

  /* ------------------------------------------------------------------ *
   * ✏️✏️✏️ WHEEL SETTINGS ✏️✏️✏️
   * ------------------------------------------------------------------ */
  const CONFIG = {
    brandName: 'WinLordz',                 // ← name shown at the top left
    claimUrl: 'https://winlordz.com',    // ← site opened by "Claim my bonus".
                                            //   A https://t.me/... link opens directly inside Telegram.
    bonusAmount: 2500,                      // ← counter amount (also change "$2,500" in the texts below)
    currency: '$',                          // ← symbol shown before the amount
    persist: true,                          // ← keep progress: when the user comes back, the wheel stays won.
                                            //   The bot's /reset command resets the wheel.
    spinDurationMs: 5600,                   // ← length of one spin (milliseconds)
    jackpotSpinMs: 9000,                    // ← length of the jackpot spin (the 2nd one): it slows right down,
                                            //   crawls over a LOST and tips onto the $2,500 by a hair at the very end
    winSound: 'win.mp3',                    // ← sound played when the $2,500 jackpot is won (file next to index.html)
    winSoundVolume: 0.9,                    // ← its volume: 0.5 = quieter, 1 = original file
    coinSounds: true,                       // ← coin sounds (shower + counter) on top of the music. false = music only
    coinVolume: 1.6,                        // ← coin volume: 1 = soft, 2 = louder
    ignoreSilentSwitch: true,               // ← iPhone: play the sound even when the phone is on silent (like a video)
    // Result of each spin, in order (segment ids below): 1st spin → +1 spin, 2nd spin → jackpot
    script: ['spin', 'jackpot'],
  };
  // ✏️✏️✏️✏️✏️✏️✏️✏️✏️✏️✏️✏️✏️✏️✏️✏️✏️

  /* Segments, clockwise from the top. The +1 Spin sits right next to the
     jackpot so the first spin reads as a near miss. */
  const SEGMENTS = [
    { id: 'jackpot',  label: '$2,500',     kind: 'jackpot', halo: 'rgba(255,214,90,.85)',  symbol: 'moneybag',
      name: '$2,500 Bonus', model: 'Loot Bag · Money Bag',
      tag: 'Jackpot',
      backdrop: ['#f7da86', '#b47a1c', '#6a4204'] },
    { id: 'spin',     label: '+1 SPIN',    kind: 'spin',    halo: 'rgba(140,255,190,.8)',  symbol: 'clover',
      name: '+1 Free Spin', model: 'Clover Pin · Kelly Green',
      tag: 'Bonus',
      backdrop: ['#8fe6a0', '#27864f', '#0d4a29'] },
    { id: 'lost1', label: 'LOST', kind: 'lost' },
    { id: 'pepe',     label: 'PLUSH PEPE', kind: 'nft', halo: 'rgba(120,230,150,.55)', symbol: 'heart',
      name: 'Plush Pepe', model: 'Emerald Plush',
      backdrop: ['#7fcf93', '#2a6c47', '#113b24'] },
    { id: 'lowrider', label: 'LOW RIDER',  kind: 'nft', halo: 'rgba(100,220,190,.5)',  symbol: 'lowrider',
      name: 'Low Rider', model: 'Green Deville',
      backdrop: ['#62cba8', '#1c6c58', '#0a3c30'] },
    { id: 'lost2', label: 'LOST', kind: 'lost' },
    { id: 'snoop',    label: 'SNOOP DOGG', kind: 'nft', halo: 'rgba(190,230,110,.5)',  symbol: 'crown',
      name: 'Snoop Dogg', model: 'King Snoop',
      backdrop: ['#bcdc72', '#5a8728', '#2c470f'] },
    { id: 'westside', label: 'WESTSIDE',   kind: 'nft', halo: 'rgba(240,210,110,.5)',  symbol: 'westsidehand',
      name: 'Westside Sign', model: 'Big Fan',
      backdrop: ['#e4cb74', '#8a7629', '#473a0b'] },
    { id: 'lost3', label: 'LOST', kind: 'lost' },
    { id: 'cap',      label: "DUROV'S CAP", kind: 'nft', halo: 'rgba(110,220,210,.5)', symbol: 'baseballcap',
      name: "Durov's Cap", model: 'Jade',
      backdrop: ['#6fd3c3', '#1e7871', '#0a423e'] },
    { id: 'swag',     label: 'SWAG BAG',   kind: 'nft', halo: 'rgba(160,225,120,.5)',  symbol: 'cash',
      name: 'Swag Bag', model: 'Cashback',
      backdrop: ['#a5d97f', '#3e7d35', '#1c4317'] },
    { id: 'lost4', label: 'LOST', kind: 'lost' },
  ];
  // Wheel order (clockwise from the top). Jackpot sits between a LOST and the +1 Spin.
  // The wheel turns clockwise, so the pointer meets the LOST right before the jackpot (2nd spin:
  // it crawls over it, then tips onto the $2,500 by a hair) and the +1 Spin right after it
  // (1st spin: it goes just past the jackpot).
  const ORDER = ['jackpot', 'lost4', 'swag', 'cap', 'lost3', 'westside', 'snoop', 'lost2', 'lowrider', 'pepe', 'lost1', 'spin'];
  SEGMENTS.sort((a, b) => ORDER.indexOf(a.id) - ORDER.indexOf(b.id));
  // Prize rail under the wheel: the jackpot, then the +1 Spin and the other prizes
  const PRIZES = SEGMENTS.filter((s) => s.kind !== 'lost');
  PRIZES.push(...PRIZES.splice(1).reverse());
  const N = SEGMENTS.length;
  const STEP = 360 / N;

  /* ------------------------------------------------------------------ *
   * Texts
   * ------------------------------------------------------------------ */
  const T = {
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
    claimCta: 'Claim my bonus', claimMain: 'Claim my $2,500 bonus', lost: 'LOST', bigWin: 'BIG WIN',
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

  /* ------------------------------------------------------------------ *
   * Helpers
   * ------------------------------------------------------------------ */
  const $ = (s, r = document) => r.querySelector(s);
  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const fmt = (n) => Math.round(n).toLocaleString('en-US');
  const SVGNS = 'http://www.w3.org/2000/svg';
  // Device storage can be blocked (e.g. Telegram Web): in that case, keep going without crashing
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
  // The jackpot sound file is downloaded as soon as the page opens, so it is ready at the win
  const winSoundFile = CONFIG.winSound
    ? fetch(CONFIG.winSound).then((r) => (r.ok ? r.arrayBuffer() : null)).catch(() => null)
    : Promise.resolve(null);
  const decodeAudio = (c, ab) => new Promise((res, rej) => {
    const p = c.decodeAudioData(ab, res, rej); // callback form for older iOS
    if (p && p.then) p.then(res, rej);
  });
  // iPhone: by default Web Audio is silenced by the side "silent" switch. Like a video,
  // play through it (iOS 17+). Set CONFIG.ignoreSilentSwitch to false to respect it.
  if (CONFIG.ignoreSilentSwitch !== false && navigator.audioSession) {
    try { navigator.audioSession.type = 'playback'; } catch (_) {}
  }

  // Sound diagnostics: open the page with "?debug=1" to see what happens with the sound
  const DEBUG = /[?&]debug\b/.test(location.search);
  const dbgBox = DEBUG ? (() => {
    const b = document.createElement('pre');
    b.style.cssText = 'position:fixed;left:6px;right:6px;bottom:6px;z-index:99;max-height:40vh;overflow:auto;margin:0;padding:8px;'
      + 'font:11px/1.35 monospace;color:#9dffc6;background:rgba(0,0,0,.85);border-radius:8px;white-space:pre-wrap;pointer-events:none';
    document.addEventListener('DOMContentLoaded', () => document.body.appendChild(b));
    if (document.body) document.body.appendChild(b);
    return b;
  })() : null;
  const dbg = (m) => { if (dbgBox) dbgBox.textContent += `${(performance.now() / 1000).toFixed(1)}s  ${m}\n`; };
  dbg(`son coupé (bouton) : ${store.get('lw_muted') === '1' ? 'OUI' : 'non'} · audioSession iOS : ${navigator.audioSession ? navigator.audioSession.type : 'absent'}`);
  winSoundFile.then((ab) => dbg(ab ? `fichier ${CONFIG.winSound} chargé (${Math.round(ab.byteLength / 1024)} Ko)` : `⚠ fichier ${CONFIG.winSound} INTROUVABLE`));

  const sound = {
    ctx: null, bus: null, noiseBuf: null, winReady: null, winSrc: null,
    muted: store.get('lw_muted') === '1',
    ensure() {
      if (this.muted) return null;
      if (!this.ctx) {
        const C = window.AudioContext || window.webkitAudioContext; if (!C) return null;
        this.ctx = new C();
        const ctx = this.ctx;
        dbg(`AudioContext créé (${ctx.state})`);
        ctx.onstatechange = () => dbg(`AudioContext → ${ctx.state}`);
        this.winReady = winSoundFile.then((ab) => (ab ? decodeAudio(ctx, ab) : null))
          .then((b) => { if (b) dbg(`son décodé (${b.duration.toFixed(1)} s)`); return b; })
          .catch((e) => { dbg(`⚠ décodage impossible : ${e && e.message}`); return null; });
        // Master output: overall volume → soft top end (no harsh highs) → limiter (no sudden peaks)
        const comp = this.ctx.createDynamicsCompressor();
        comp.threshold.value = -26; comp.knee.value = 10; comp.ratio.value = 8;
        comp.attack.value = 0.002; comp.release.value = 0.2;
        const tame = this.ctx.createBiquadFilter();
        tame.type = 'lowpass'; tame.frequency.value = 6500; tame.Q.value = 0.5;
        this.bus = this.ctx.createGain();
        this.bus.gain.value = 0.5; // ✏️ MASTER_VOLUME: 0.3 = quieter, 0.7 = louder
        this.bus.connect(tame).connect(comp).connect(this.ctx.destination);
      }
      // "suspended" (autoplay rules) or "interrupted" (iOS: call, other app…): wake it up
      if (this.ctx.state !== 'running') { const p = this.ctx.resume(); if (p && p.catch) p.catch(() => {}); }
      return this.ctx;
    },
    // Called on every tap: iPhone / Telegram only allow sound that was "unlocked" by a touch.
    // Playing a tiny silent sound inside the tap unlocks audio for the rest of the session.
    unlocked: false,
    unlock() {
      const c = this.ensure(); if (!c) return;
      if (this.unlocked && c.state === 'running') return;
      try {
        const s = c.createBufferSource(); s.buffer = c.createBuffer(1, 1, 22050);
        s.connect(c.destination); s.start(0);
        this.unlocked = true;
      } catch (_) {}
    },
    noise() {
      if (!this.noiseBuf) {
        const c = this.ctx, n = c.sampleRate;
        this.noiseBuf = c.createBuffer(1, n, n);
        const d = this.noiseBuf.getChannelData(0);
        for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
      }
      return this.noiseBuf;
    },
    // Volume envelope: quick attack, then exponential fade
    env(g, t, peak, attack, dur) {
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(peak, t + attack);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    },
    toneAt(freq, t, dur, { type = 'sine', gain = 0.12, slide = 0 } = {}) {
      const c = this.ctx;
      const o = c.createOscillator(), g = c.createGain();
      o.type = type; o.frequency.setValueAtTime(freq, t);
      if (slide) o.frequency.exponentialRampToValueAtTime(freq * slide, t + dur);
      this.env(g, t, gain, 0.01, dur);
      o.connect(g).connect(this.bus); o.start(t); o.stop(t + dur + 0.02);
    },
    tone(freq, t0, dur, opts) { const c = this.ensure(); if (c) this.toneAt(freq, c.currentTime + t0, dur, opts); },
    /* A real coin dropping on a table / a pile does not "ring" like a bell:
       it makes a short dry metal "tchik", then bounces 1–2 times, each bounce
       quicker and softer than the last ("tchik-tchik-tk"). That's what this does. */
    // One contact of the coin: very short metallic ring + tiny click
    chink(t, base, gain, out) {
      const c = this.ctx;
      [[1, 1, 0.12], [1.48, 0.4, 0.075], [2.05, 0.2, 0.045]].forEach(([ratio, amp, decay]) => {
        const o = c.createOscillator(), g = c.createGain();
        o.frequency.value = base * ratio;
        const d = decay * (0.75 + Math.random() * 0.5);
        this.env(g, t, gain * amp, 0.0015, d);
        o.connect(g).connect(out); o.start(t); o.stop(t + d + 0.03);
      });
      const n = c.createBufferSource(), bp = c.createBiquadFilter(), g = c.createGain();
      n.buffer = this.noise(); bp.type = 'bandpass'; bp.frequency.value = 2400 + Math.random() * 800; bp.Q.value = 0.8;
      this.env(g, t, gain * 0.5, 0.0008, 0.012);
      n.connect(bp).connect(g).connect(out); n.start(t, Math.random() * 0.8); n.stop(t + 0.03);
    },
    // One coin = first hit + small bounces
    //   ✏️ COIN_PITCH: each coin has its own size, between 1.6 and 2.4 kHz
    clink(t, gain = 0.03, pan = 0, dest = this.bus) {
      const c = this.ctx;
      gain *= CONFIG.coinVolume || 1;
      let out = dest;
      if (c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = pan; p.connect(dest); out = p; }
      const base = 1600 + Math.random() * 800; // COIN_PITCH
      const bounces = 1 + (Math.random() < 0.7 ? 1 : 0) + (Math.random() < 0.35 ? 1 : 0);
      let tt = t, g = gain, gap = 0.05 + Math.random() * 0.04;
      for (let b = 0; b < bounces; b++) {
        this.chink(tt, base * (1 + (Math.random() - 0.5) * 0.012), g, out);
        tt += gap; gap *= 0.65; g *= 0.4;
      }
    },
    // A handful of coins falling on the pile: dense at the start, the last ones trickle down
    handful(t, count = 10, spread = 0.8, gain = 0.035) {
      for (let i = 0; i < count; i++) {
        const dt = spread * Math.pow(Math.random(), 1.6);
        const g = gain * (0.5 + Math.random() * 0.5) * (1 - (dt / spread) * 0.6);
        this.clink(t + dt, g, Math.random() * 1.2 - 0.6);
      }
    },
    // Deep hit for the BIG WIN slam
    boom(t, gain = 0.5) {
      const c = this.ctx;
      const o = c.createOscillator(), g = c.createGain();
      o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.45);
      this.env(g, t, gain, 0.008, 0.8);
      o.connect(g).connect(this.bus); o.start(t); o.stop(t + 0.85);
      const n = c.createBufferSource(), lp = c.createBiquadFilter(), ng = c.createGain();
      n.buffer = this.noise(); lp.type = 'lowpass'; lp.frequency.value = 1000;
      this.env(ng, t, gain * 0.45, 0.002, 0.25);
      n.connect(lp).connect(ng).connect(this.bus); n.start(t); n.stop(t + 0.3);
    },
    // Rising air just before the slam
    whoosh(t, dur = 0.42, gain = 0.14) {
      const c = this.ctx;
      const n = c.createBufferSource(), bp = c.createBiquadFilter(), g = c.createGain();
      n.buffer = this.noise(); bp.type = 'bandpass'; bp.Q.value = 1.2;
      bp.frequency.setValueAtTime(350, t); bp.frequency.exponentialRampToValueAtTime(2600, t + dur);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(gain, t + dur * 0.9);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.06);
      n.connect(bp).connect(g).connect(this.bus); n.start(t); n.stop(t + dur + 0.1);
    },
    // Brassy chord note
    stab(freq, t, dur = 0.9, gain = 0.045) {
      const c = this.ctx;
      const o = c.createOscillator(), lp = c.createBiquadFilter(), g = c.createGain();
      o.type = 'sawtooth'; o.frequency.setValueAtTime(freq, t);
      lp.type = 'lowpass'; lp.frequency.setValueAtTime(2400, t); lp.frequency.exponentialRampToValueAtTime(700, t + dur);
      this.env(g, t, gain, 0.015, dur);
      o.connect(lp).connect(g).connect(this.bus); o.start(t); o.stop(t + dur + 0.05);
    },
    tick() { this.tone(1800, 0, 0.035, { type: 'triangle', gain: 0.05 }); },
    start() { this.tone(220, 0, 0.35, { type: 'sawtooth', gain: 0.03, slide: 3 }); },
    bonus() { [660, 880, 1320].forEach((f, i) => this.tone(f, i * 0.09, 0.3, { type: 'triangle', gain: 0.08 })); },
    // BIG WIN: whoosh → slam (boom + low chord) → a big pour of coins
    bigWin() {
      const c = this.ensure(); if (!c) return;
      const t = c.currentTime + 0.02, hit = t + 0.42;
      this.whoosh(t);
      this.boom(hit);
      [196, 262, 330, 392].forEach((f) => this.stab(f, hit, 1.1, 0.03));
      this.handful(hit + 0.03, 10, 0.9, 0.055);
    },
    // End of the counter: final hit + the last few coins
    tada() {
      const c = this.ensure(); if (!c) return;
      const t = c.currentTime + 0.01;
      this.boom(t, 0.28);
      [262, 330, 392, 523].forEach((f) => this.stab(f, t, 1.4, 0.026));
      this.handful(t + 0.02, 7, 0.6, 0.05);
    },
    coin() { const c = this.ensure(); if (c) this.clink(c.currentTime + 0.005, 0.032, Math.random() * 0.6 - 0.3); },
    // Jackpot: plays the sound file. If it can't be loaded (e.g. page opened from file://),
    // falls back to the synthesized BIG WIN sound.
    playWin() {
      if (this.muted) { dbg('jackpot : son coupé par le bouton 🔇, rien à jouer'); return; }
      const c = this.ensure(); if (!c) { dbg('⚠ jackpot : Web Audio indisponible'); return; }
      this.winReady.then((buf) => {
        if (this.muted) return;
        if (c.state !== 'running') { const p = c.resume(); if (p && p.catch) p.catch(() => {}); }
        if (!buf) { dbg('jackpot : fichier absent → son de secours'); this.bigWin(); return; }
        dbg(`jackpot : lecture du son (AudioContext ${c.state})`);
        this.stopWin();
        const src = c.createBufferSource(), g = c.createGain();
        src.buffer = buf; g.gain.value = CONFIG.winSoundVolume;
        // Played as is (not through the coin filters/limiter) so it keeps its original sound
        src.connect(g).connect(c.destination);
        src.start();
        this.winSrc = src;
      });
    },
    stopWin() {
      if (this.winSrc) { try { this.winSrc.stop(); } catch (_) {} this.winSrc = null; }
    },
  };

  /* Coin rain sound: a short shower of coins when the jackpot hits, which then
     slows down and fades out by itself (the visual rain keeps going, in silence). */
  const RAIN_SECONDS = 5; // ✏️ how long the coin shower is heard
  const rainSound = (() => {
    let timer = 0, out = null, nextT = 0, startT = 0, wanted = false;
    const rate = (age) => (age < 1.2 ? 9 : Math.max(2, 9 - (age - 1.2) * 2.2)); // coins per second
    function schedule() {
      const c = sound.ensure(); if (!c || !out) return;
      if (c.currentTime - startT > RAIN_SECONDS + 0.3) { clearInterval(timer); timer = 0; wanted = false; return; }
      const horizon = c.currentTime + 0.3;
      if (nextT < c.currentTime) nextT = c.currentTime + 0.02;
      while (nextT < horizon) {
        const pan = Math.random() * 1.4 - 0.7, g = 0.045 * (0.5 + Math.random() * 0.6);
        sound.clink(nextT, g, pan, out);
        nextT += -Math.log(1 - Math.random()) / rate(nextT - startT);
      }
    }
    function run(fresh) {
      const c = sound.ensure(); if (!c) return;
      if (!out) { out = c.createGain(); out.connect(sound.bus); }
      const now = c.currentTime;
      out.gain.cancelScheduledValues(now);
      out.gain.setValueAtTime(0.0001, now);
      if (fresh) {
        out.gain.exponentialRampToValueAtTime(0.8, now + 0.2);
        out.gain.setValueAtTime(0.8, now + 1.5);
        out.gain.exponentialRampToValueAtTime(0.0001, now + RAIN_SECONDS);
        startT = now;
      } else {
        // Back from the background: only the soft tail of the shower, then silence
        out.gain.exponentialRampToValueAtTime(0.3, now + 0.4);
        out.gain.exponentialRampToValueAtTime(0.0001, now + 2);
        startT = now - (RAIN_SECONDS - 2);
      }
      nextT = now + 0.05;
      clearInterval(timer); timer = setInterval(schedule, 80); schedule();
    }
    return {
      start() { wanted = true; run(true); },
      resume() { if (wanted && !timer) run(false); },
      pause() {
        clearInterval(timer); timer = 0;
        const c = sound.ctx; if (!c || !out) return;
        const now = c.currentTime;
        out.gain.cancelScheduledValues(now);
        out.gain.setValueAtTime(Math.max(out.gain.value, 0.0001), now);
        out.gain.exponentialRampToValueAtTime(0.0001, now + 0.35);
      },
      stop() { wanted = false; this.pause(); },
    };
  })();

  /* ------------------------------------------------------------------ *
   * State
   * ------------------------------------------------------------------ */
  // BOT HOOK: the /reset command opens the wheel with "?reset=1" → clear the saved progress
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
    meta.querySelector('.prize__name').textContent = s.name;
    meta.querySelector('.prize__sub').textContent = s.tag || s.model;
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
      spinBtn.className = 'btn btn--gold btn--pulse';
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

  /* Jackpot spin (the 2nd one): a long slowdown, a slow crawl over the LOST just before the jackpot…
     and it tips onto the $2,500 by a hair at the very end, then creeps a few degrees and stops.
     Gives the easing (0 → 1) of a spin of `total` degrees lasting `ms` that stops `over` degrees
     past the edge of the jackpot. */
  function suspenseEase(total, ms, over) {
    const T = ms / 1000, TA = T * 0.56, TB = T * 0.26, TC = T - TA - TB; // main spin · LOST crawl · last creep
    const vc = 2 * over / TC;            // speed (°/s) when it tips onto the $2,500
    const vB = 2 * STEP / TB - vc;       // speed when it reaches the LOST
    const aB = (vB - vc) / TB;           // braking over the LOST
    const DA = total - STEP - over;      // distance of the main spin
    const c = 4 * (DA / TA - vB - aB * TA / 2);
    return (u) => {
      const t = u * T;
      let x;
      if (t < TA) { // fast, then slower and slower (speed meets the LOST crawl smoothly)
        const s = t / TA;
        x = TA * (vB * s + aB * TA * (s - s * s / 2) + c * (1 - Math.pow(1 - s, 4)) / 4);
      } else if (t < TA + TB) { // over the LOST, braking
        const s = t - TA;
        x = DA + vB * s - aB * s * s / 2;
      } else { // onto the $2,500 by a hair, then stops
        const s = Math.min(t - TA - TB, TC);
        x = DA + STEP + vc * s - (vc / TC) * s * s / 2;
      }
      return x / total;
    };
  }

  function animateRotation(from, to, duration, onFrame, ease = easeOut) {
    return new Promise((resolve) => {
      const t0 = performance.now();
      const frame = (now) => {
        const t = Math.min(1, (now - t0) / duration);
        const v = from + (to - from) * ease(t);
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
    // Jackpot: stops just past its edge, on the side of the LOST it crawled over. Otherwise: around the middle.
    const suspense = targetId === 'jackpot', over = 3; // degrees past the edge
    const offset = suspense ? over - STEP / 2 : (Math.random() * 2 - 1) * STEP * 0.28;
    const desired = (((-idx * STEP + offset) % 360) + 360) % 360;
    const current = ((rotation % 360) + 360) % 360;
    let delta = desired - current; if (delta < 0) delta += 360;
    const target = rotation + 360 * 6 + delta;

    lastIdx = Math.floor((rotation + STEP / 2) / STEP);
    if (suspense) {
      const ms = CONFIG.jackpotSpinMs || 9000;
      await animateRotation(rotation, target, ms, applyRotation, suspenseEase(target - rotation, ms, over));
    } else {
      await animateRotation(rotation, target, CONFIG.spinDurationMs, applyRotation);
    }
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

  // BIG WIN letters (each one bounces in with a small delay)
  const bigWinEl = $('#bigWin');
  [...T.bigWin].forEach((ch, i) => {
    const s = el('span', ch === ' ' ? 'sp' : '');
    if (ch !== ' ') s.textContent = ch;
    s.style.setProperty('--i', i);
    bigWinEl.appendChild(s);
  });
  const winInner = win.querySelector('.win__inner');
  function shake() { winInner.classList.remove('shake'); void winInner.offsetWidth; winInner.classList.add('shake'); }

  async function openWin(instant = false) {
    win.classList.add('open');
    if (tg && inTelegram && tg.isVersionAtLeast && tg.isVersionAtLeast('6.1')) try { tg.setHeaderColor('#0b3a21'); } catch (_) {}
    if (winGift.anim) winGift.anim.play();
    haptic.notify('success');
    sound.playWin();
    confetti.burst();
    // The BIG WIN slam: screen shake + endless coin rain
    setTimeout(() => {
      shake(); haptic.impact('heavy');
      confetti.rain.start();
      if (CONFIG.coinSounds) {
        const c = sound.ensure();
        if (c) sound.handful(c.currentTime + 0.01, 10, 0.8, 0.045); // a handful of coins on the slam
        rainSound.start();                                           // then the coin shower
      }
    }, 440);
    if (instant) {
      winAmount.textContent = fmt(CONFIG.bonusAmount);
      win.classList.add('reveal');
      return;
    }
    await sleep(500);
    await countUp(CONFIG.bonusAmount, 1900);
    amountBox.classList.add('done');
    haptic.impact('heavy');
    if (CONFIG.coinSounds) sound.tada();
    shake();
    confetti.burst(0.6);
    win.classList.add('reveal');
  }

  function countUp(to, dur) {
    return new Promise((resolve) => {
      const t0 = performance.now(); let lastBuzz = 0, lastCoin = 0;
      const ease = (t) => (t === 1 ? 1 : 1 - Math.pow(2, -10 * t));
      const f = (now) => {
        const t = Math.min(1, (now - t0) / dur);
        winAmount.textContent = fmt(to * ease(t));
        if (now - lastBuzz > 70 && t < 0.9) { lastBuzz = now; haptic.select(); }
        if (now - lastCoin > 130 && t < 0.85) { lastCoin = now; if (CONFIG.coinSounds) sound.coin(); } // one coin every ~0.13 s, not a machine gun
        if (t < 1) requestAnimationFrame(f); else resolve();
      };
      requestAnimationFrame(f);
    });
  }

  function claim() {
    haptic.impact('medium');
    rainSound.stop(); // the coin sound stops when the player leaves for the bonus link
    const url = CONFIG.claimUrl;
    if (inTelegram) {
      try {
        // Telegram link (channel, group, another bot…): open it inside Telegram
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
    let W = 0, H = 0, dpr = 1, parts = [], raf = 0, rainTimer = 0, rainTicks = 0;
    const reduceMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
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
    // Gold coins for the endless rain: front (with $) and back, drawn once
    function coinSprite(back) {
      const s = 96, r = s / 2 - 3, c = document.createElement('canvas');
      c.width = c.height = s;
      const g = c.getContext('2d');
      let grd = g.createLinearGradient(0, 0, s, s);
      grd.addColorStop(0, '#fff2b0'); grd.addColorStop(0.5, '#e9a713'); grd.addColorStop(1, '#8a5600');
      g.fillStyle = grd; g.beginPath(); g.arc(s / 2, s / 2, r, 0, Math.PI * 2); g.fill();
      grd = g.createRadialGradient(s * 0.38, s * 0.32, 4, s / 2, s / 2, r * 0.85);
      grd.addColorStop(0, back ? '#ffe9a0' : '#fff8d6'); grd.addColorStop(0.45, back ? '#f0b52a' : '#ffd24d'); grd.addColorStop(1, back ? '#b47400' : '#d18f0a');
      g.fillStyle = grd; g.beginPath(); g.arc(s / 2, s / 2, r * 0.82, 0, Math.PI * 2); g.fill();
      g.strokeStyle = 'rgba(120, 70, 0, .45)'; g.lineWidth = 2.5; g.beginPath(); g.arc(s / 2, s / 2, r * 0.64, 0, Math.PI * 2); g.stroke();
      if (!back) {
        g.fillStyle = 'rgba(125, 72, 0, .85)'; g.font = `900 ${s * 0.44}px system-ui, -apple-system, sans-serif`;
        g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('$', s / 2, s / 2 + 3);
      }
      g.globalCompositeOperation = 'source-atop';
      const sh = g.createLinearGradient(0, 0, s, s);
      sh.addColorStop(0.28, 'rgba(255,255,255,0)'); sh.addColorStop(0.4, 'rgba(255,255,255,.6)'); sh.addColorStop(0.52, 'rgba(255,255,255,0)');
      g.fillStyle = sh; g.fillRect(0, 0, s, s);
      return c;
    }
    const COIN = [coinSprite(false), coinSprite(true)];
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
    function spawnCoins(n) {
      for (let i = 0; i < n; i++) {
        parts.push({
          coin: true, x: Math.random() * W, y: -40 - Math.random() * 60,
          vx: (Math.random() - 0.5) * 1.2, vy: 2 + Math.random() * 3, term: 6 + Math.random() * 4,
          size: 20 + Math.random() * 18, r: (Math.random() - 0.5) * 0.5, vr: (Math.random() - 0.5) * 0.04,
          flip: Math.random() * Math.PI * 2, vf: 0.1 + Math.random() * 0.16, life: 0, max: 1200,
        });
      }
    }
    let last = 0;
    function loop(now) {
      // Time-based motion: same speed on slow phones, so coins never pile up when frames drop
      const dt = last ? Math.min(4, Math.max(0.5, (now - last) / 16.667)) : 1;
      last = now;
      cx.clearRect(0, 0, W, H);
      parts = parts.filter((p) => p.life < p.max && p.y < H + 60);
      for (const p of parts) {
        p.life += dt;
        if (p.coin) {
          p.vy = Math.min(p.vy + 0.14 * dt, p.term); p.x += p.vx * dt; p.y += p.vy * dt;
        } else {
          const drag = Math.pow(0.985, dt);
          p.vx *= drag; p.vy = p.vy * drag + 0.22 * dt;
          p.x += (p.vx + Math.sin(p.life * 0.05) * 0.4) * dt; p.y += p.vy * dt;
        }
        p.r += p.vr * dt; p.flip += p.vf * dt;
        const fade = p.coin ? 1 : Math.min(1, (p.max - p.life) / 40);
        cx.save(); cx.globalAlpha = fade; cx.translate(p.x, p.y); cx.rotate(p.r);
        if (p.coin) {
          const k = Math.cos(p.flip); // spinning coin: squash it horizontally, show its back half of the time
          cx.scale(Math.max(0.1, Math.abs(k)), 1);
          cx.drawImage(COIN[k < 0 ? 1 : 0], -p.size / 2, -p.size / 2, p.size, p.size);
        } else if (p.sprite) {
          cx.scale(Math.abs(Math.cos(p.flip)) * 0.6 + 0.4, 1);
          cx.drawImage(p.sprite, -p.size / 2, -p.size / 2, p.size, p.size);
        } else {
          cx.scale(1, Math.cos(p.flip));
          cx.fillStyle = p.color; cx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        }
        cx.restore();
      }
      if (parts.length) raf = requestAnimationFrame(loop); else { raf = 0; last = 0; }
    }
    function rainTick() {
      const n = rainTicks++ < 22 ? 3 : 1 + (Math.random() < 0.45 ? 1 : 0);
      let coins = 0;
      for (const p of parts) if (p.coin) coins++;
      if (coins < 70) spawnCoins(reduceMotion ? 1 : n); // never more than 70 coins on screen
      if (!raf) raf = requestAnimationFrame(loop);
    }
    return {
      burst(scale = 1) {
        resize();
        spawn(Math.round(140 * scale), true);
        let n = 0;
        const rain = setInterval(() => { spawn(Math.round(8 * scale), false); if (++n > 30) clearInterval(rain); }, 120);
        if (!raf) raf = requestAnimationFrame(loop);
      },
      // Endless coin rain while the win screen is open (paused while the app is in the background)
      rain: {
        start() { if (rainTimer) return; resize(); rainTimer = setInterval(rainTick, 100); rainTick(); },
        pause() { clearInterval(rainTimer); rainTimer = 0; },
        resume() { if (!rainTimer) { rainTicks = 99; this.start(); } },
      },
    };
  })();

  /* ------------------------------------------------------------------ *
   * Events
   * ------------------------------------------------------------------ */
  // Unlock audio on any touch/click (iPhone + Telegram block sound that no tap has unlocked)
  ['pointerdown', 'touchend', 'click'].forEach((e) =>
    document.addEventListener(e, () => sound.unlock(), { capture: true, passive: true }));

  spinBtn.addEventListener('click', () => { haptic.impact('light'); if (won()) { openWin(true); } else spin(); });
  hubBtn.addEventListener('click', () => { if (!won()) spin(); });

  // Sound on/off: the header button and the one on the win screen stay in sync
  const muteBtns = [$('#soundBtn'), $('#winMute')].filter(Boolean);
  const syncMute = () => muteBtns.forEach((b) => b.classList.toggle('muted', sound.muted));
  syncMute();
  muteBtns.forEach((b) => b.addEventListener('click', () => {
    sound.muted = !sound.muted;
    store.set('lw_muted', sound.muted ? '1' : '0');
    syncMute();
    haptic.select();
    if (sound.muted) { rainSound.pause(); sound.stopWin(); } else if (win.classList.contains('open')) rainSound.resume();
  }));

  // App in the background (other app, minimized, link opened…): pause the coin rain, resume when back
  const pauseRain = () => { rainSound.pause(); sound.stopWin(); confetti.rain.pause(); };
  const resumeRain = () => { if (win.classList.contains('open')) { rainSound.resume(); confetti.rain.resume(); } };
  document.addEventListener('visibilitychange', () => (document.hidden ? pauseRain() : resumeRain()));
  if (inTelegram && tg.onEvent) {
    try { tg.onEvent('deactivated', pauseRain); tg.onEvent('activated', resumeRain); } catch (_) {}
  }

  // Telegram back button closes overlays
  if (inTelegram && tg.BackButton && tg.isVersionAtLeast && tg.isVersionAtLeast('6.1')) {
    const obs = new MutationObserver(() => {
      const open = sheet.classList.contains('open');
      open ? tg.BackButton.show() : tg.BackButton.hide();
    });
    obs.observe(sheet, { attributes: true, attributeFilter: ['class'] });
    tg.BackButton.onClick(closeSheet);
  }

  // Initial position: slightly offset so the jackpot is not exactly under the pointer (+1 Spin side)
  rotation = STEP * 0.5 + 8;
  wheel.style.transform = `rotate(${rotation}deg)`;
  renderUI();
  if (won()) {
    const it = items.querySelector('.seg-item[data-id="jackpot"]');
    rotation = 0; wheel.style.transform = 'rotate(0deg)';
    it && it.classList.add('is-win');
    wheelWrap.classList.add('landed');
  }
})();
