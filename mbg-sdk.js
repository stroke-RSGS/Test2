/* MBG (Main Browser Gratis) - Shared Portal SDK (Kopgab Merah Putih)
 * Handles: coins/quota wallet, high scores, Ambil Jatah streak, Web Audio SFX,
 * portal rank, mobile fullscreen, and clean Ad-slot hook ready for AdSense/Poki/CrazyGames.
 */
(function(global) {
  const STORAGE_KEY = 'mbg_kopgab_portal_v2';

  const DEFAULT_STATE = {
    coins: 500,
    totalEarned: 500,
    jatahCount: 0,
    lastJatahTs: 0,
    streak: 0,
    soundOn: true,
    scores: {},     // { gameId: bestScore }
    plays: {},      // { gameId: playCount }
    achievements: {},
    adMode: false   // Toggle preview monetisasi di portal
  };

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return Object.assign({}, DEFAULT_STATE, { scores: {}, plays: {}, achievements: {} });
      const parsed = JSON.parse(raw);
      return Object.assign({}, DEFAULT_STATE, parsed, {
        scores: Object.assign({}, parsed.scores || {}),
        plays: Object.assign({}, parsed.plays || {}),
        achievements: Object.assign({}, parsed.achievements || {})
      });
    } catch (e) {
      return Object.assign({}, DEFAULT_STATE, { scores: {}, plays: {}, achievements: {} });
    }
  }

  function saveState(state) {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) {}
  }

  const RANKS = [
    { min: 0,     title: 'Warga Baru', badge: '🪪' },
    { min: 1500,  title: 'Relawan Dapur', badge: '🍲' },
    { min: 4000,  title: 'Operator SPPG', badge: '📋' },
    { min: 9000,  title: 'Juragan Kopdes', badge: '🏪' },
    { min: 18000, title: 'Raja Tol Jakarta', badge: '🏍️' },
    { min: 35000, title: 'Dirjen Antek Aseng', badge: '🛰️' },
    { min: 65000, title: 'Bos Besar Kopgab', badge: '👑' }
  ];

  // --- Lightweight Web Audio Synthesizer ---
  let audioCtx = null;
  function ensureAudio() {
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) audioCtx = new AC();
    }
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  function tone(freq, dur, type, vol, slideTo, delay) {
    const st = loadState();
    if (!st.soundOn) return;
    const ctx = ensureAudio();
    if (!ctx) return;
    const t0 = ctx.currentTime + (delay || 0);
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.linearRampToValueAtTime(vol != null ? vol : 0.14, t0 + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  function noiseBurst(dur, vol, filterFreq, type) {
    const st = loadState();
    if (!st.soundOn) return;
    const ctx = ensureAudio();
    if (!ctx) return;
    const sampleRate = ctx.sampleRate;
    const len = Math.max(1, Math.floor(sampleRate * dur));
    const buffer = ctx.createBuffer(1, len, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = type || 'lowpass';
    filter.frequency.value = filterFreq || 1200;
    const gain = ctx.createGain();
    const t0 = ctx.currentTime;
    gain.gain.setValueAtTime(vol != null ? vol : 0.1, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(t0);
  }

  const sfx = {
    unlock: ensureAudio,
    click: () => tone(520, 0.055, 'triangle', 0.08, 720),
    coin: () => { tone(880, 0.09, 'sine', 0.12, 1180, 0); tone(1320, 0.16, 'triangle', 0.11, 1760, 0.06); },
    cash: () => { tone(740, 0.08, 'sine', 0.12, 990, 0); tone(1100, 0.09, 'sine', 0.12, 1480, 0.055); tone(1660, 0.2, 'triangle', 0.1, 1980, 0.11); },
    pop: () => tone(320, 0.08, 'sine', 0.12, 680),
    stamp: () => { tone(140, 0.14, 'square', 0.14, 52); noiseBurst(0.08, 0.15, 700, 'lowpass'); },
    upgrade: () => {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, 0.18, 'triangle', 0.11, f * 1.01, i * 0.07));
    },
    error: () => { tone(190, 0.12, 'sawtooth', 0.09, 130, 0); tone(140, 0.16, 'sawtooth', 0.09, 95, 0.1); },
    alert: () => {
      tone(680, 0.16, 'sawtooth', 0.1, 920, 0);
      tone(920, 0.16, 'sawtooth', 0.1, 680, 0.16);
    },
    horn: () => {
      // Classic dual-tone Indonesian motorbike horn ("Tiiin-tiiin!")
      tone(420, 0.17, 'sawtooth', 0.08, 415, 0);
      tone(525, 0.17, 'sawtooth', 0.07, 520, 0);
      tone(420, 0.22, 'sawtooth', 0.08, 415, 0.2);
      tone(525, 0.22, 'sawtooth', 0.07, 520, 0.2);
    },
    sizzle: () => noiseBurst(0.24, 0.06, 3600, 'highpass'),
    whoosh: () => {
      tone(220, 0.22, 'sine', 0.08, 720, 0);
      noiseBurst(0.24, 0.07, 1600, 'bandpass');
    },
    crash: () => {
      noiseBurst(0.45, 0.22, 650, 'lowpass');
      tone(130, 0.35, 'sawtooth', 0.16, 36);
    },
    chime: (pitch) => tone(pitch || 660, 0.28, 'sine', 0.1, (pitch || 660) * 1.02),
    win: () => {
      [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => tone(f, 0.24, 'triangle', 0.11, f, i * 0.08));
    }
  };

  function getRank(total) {
    let r = RANKS[0];
    for (const item of RANKS) if (total >= item.min) r = item;
    return r;
  }

  function formatRp(num) {
    const n = Math.round(num || 0);
    return 'Rp ' + n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  }

  const MBG = {
    getState: loadState,
    saveState: saveState,
    isSoundOn: () => loadState().soundOn,
    toggleSound: () => {
      const st = loadState();
      st.soundOn = !st.soundOn;
      saveState(st);
      if (st.soundOn) sfx.click();
      return st.soundOn;
    },
    addCoins: (amount) => {
      const st = loadState();
      const val = Math.round(amount || 0);
      st.coins = Math.max(0, st.coins + val);
      if (val > 0) st.totalEarned += val;
      saveState(st);
      return st.coins;
    },
    recordPlay: (gameId) => {
      const st = loadState();
      st.plays[gameId] = (st.plays[gameId] || 0) + 1;
      saveState(st);
      return st.plays[gameId];
    },
    submitScore: (gameId, score) => {
      const st = loadState();
      const s = Math.round(score || 0);
      const prev = st.scores[gameId] || 0;
      const isNew = s > prev;
      if (isNew) st.scores[gameId] = s;
      saveState(st);
      return { best: st.scores[gameId] || 0, isNew: isNew };
    },
    getBest: (gameId) => loadState().scores[gameId] || 0,
    getRank: () => getRank(loadState().totalEarned),
    getAllRanks: () => RANKS,
    formatRp: formatRp,
    claimJatah: () => {
      const st = loadState();
      const now = Date.now();
      const COOLDOWN = 60 * 1000; // 1 menit parody demo cooldown supaya seru dicoba!
      const rem = st.lastJatahTs ? Math.max(0, COOLDOWN - (now - st.lastJatahTs)) : 0;
      if (rem > 0) return { ok: false, remainingMs: rem };
      const bonus = 250 + Math.min(st.streak, 6) * 50;
      st.streak = Math.min(99, st.streak + 1);
      st.jatahCount += 1;
      st.lastJatahTs = now;
      st.coins += bonus;
      st.totalEarned += bonus;
      saveState(st);
      sfx.stamp();
      setTimeout(() => sfx.cash(), 120);
      return { ok: true, bonus: bonus, streak: st.streak, coins: st.coins, jatahCount: st.jatahCount };
    },
    jatahRemainingMs: () => {
      const st = loadState();
      const COOLDOWN = 60 * 1000;
      return st.lastJatahTs ? Math.max(0, COOLDOWN - (Date.now() - st.lastJatahTs)) : 0;
    },
    // Clean hook for future AdSense / Poki / CrazyGames / rewarded ads
    requestRewardedAd: (reason, onReward) => {
      const overlay = document.createElement('div');
      overlay.style.cssText = 'position:fixed;inset:0;z-index:99999;background:rgba(5,10,18,0.88);backdrop-filter:blur(8px);display:flex;align-items:center;justify-content:center;padding:20px;font-family:system-ui,-apple-system,sans-serif;color:#fff;';
      overlay.innerHTML =
        '<div style="max-width:340px;width:100%;background:linear-gradient(155deg,#172033,#0d1320);border:1px solid rgba(255,255,255,0.16);border-radius:18px;padding:22px;text-align:center;box-shadow:0 24px 60px rgba(0,0,0,0.6);">' +
          '<div style="font-size:11px;letter-spacing:1.4px;text-transform:uppercase;color:#f5b041;font-weight:700;margin-bottom:6px;">SLOT IKLAN REWARD (SIMULASI SDK)</div>' +
          '<div style="font-size:18px;font-weight:800;margin-bottom:6px;">' + (reason || 'Bonus Kuota MBG') + '</div>' +
          '<div style="font-size:13px;color:#b8c6db;margin-bottom:16px;">Nanti tinggal sambungkan SDK Poki / CrazyGames / AdSense H5 Games di <code>shared/mbg-sdk.js</code>.</div>' +
          '<div id="mbg-ad-timer" style="font-size:32px;font-weight:900;color:#2ecc71;margin-bottom:14px;">3</div>' +
          '<div style="height:6px;background:rgba(255,255,255,0.1);border-radius:99px;overflow:hidden;"><div id="mbg-ad-bar" style="height:100%;width:0%;background:linear-gradient(90deg,#ef4444,#f59e0b,#22c55e);transition:width 0.9s linear;"></div></div>' +
        '</div>';
      document.body.appendChild(overlay);
      let left = 3;
      const bar = overlay.querySelector('#mbg-ad-bar');
      const num = overlay.querySelector('#mbg-ad-timer');
      requestAnimationFrame(() => { if (bar) bar.style.width = '33%'; });
      const iv = setInterval(() => {
        left -= 1;
        if (left > 0) {
          num.textContent = String(left);
          bar.style.width = ((3 - left + 1) / 3 * 100) + '%';
        } else {
          clearInterval(iv);
          overlay.remove();
          sfx.coin();
          if (typeof onReward === 'function') onReward();
        }
      }, 900);
    },
    toggleFullscreen: () => {
      const doc = document;
      if (!doc.fullscreenElement) {
        (doc.documentElement.requestFullscreen && doc.documentElement.requestFullscreen()).catch(() => {});
      } else {
        (doc.exitFullscreen && doc.exitFullscreen()).catch(() => {});
      }
    },
    sfx: sfx
  };

  global.MBG = MBG;
})(window);
