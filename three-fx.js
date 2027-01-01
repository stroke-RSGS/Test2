/* MBG 3D Procedural PBR & FX Engine (Three.js r128 compatible)
 * Zero external asset dependencies: Sobel normal maps, brushed metal, asphalt,
 * tiles, corrugated tin, terracotta roof, wood, concrete, glass skyscrapers,
 * GLSL sky domes, PMREM procedural reflections, articulated humans, vehicles,
 * palm trees, particle bursts, camera shake, floating popups.
 */
(function(global) {
  function checkThree() {
    if (typeof THREE !== 'undefined') return true;
    const div = document.createElement('div');
    div.style.cssText = 'position:fixed;inset:0;z-index:99999;background:#0b1120;color:#fff;display:flex;align-items:center;justify-content:center;padding:24px;text-align:center;font-family:system-ui,sans-serif;';
    div.innerHTML = '<div style="max-width:420px;background:#162033;border:1px solid #334155;border-radius:16px;padding:24px;">' +
      '<h2 style="margin:0 0 8px;color:#f59e0b;">Three.js Belum Termuat</h2>' +
      '<p style="margin:0 0 14px;color:#cbd5e1;font-size:14px;line-height:1.5;">Pastikan perangkat terhubung internet saat membuka game pertama kali (untuk memuat library 3D dari CDN), lalu muat ulang halaman.</p>' +
      '<button onclick="location.reload()" style="background:#ef4444;color:#fff;border:none;padding:10px 20px;border-radius:10px;font-weight:700;cursor:pointer;">Muat Ulang</button>' +
      '</div>';
    document.body.appendChild(div);
    return false;
  }

  function makeCanvas(w, h, fn) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const ctx = c.getContext('2d');
    fn(ctx, w, h);
    return c;
  }

  function setupTex(canvas, rx, ry, isColor, aniso) {
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(rx || 1, ry || 1);
    if (isColor) tex.encoding = THREE.sRGBEncoding;
    tex.anisotropy = Math.min(8, aniso || 4);
    tex.needsUpdate = true;
    return tex;
  }

  function heightToNormalCanvas(hCanvas, strength) {
    const w = hCanvas.width, h = hCanvas.height;
    const sctx = hCanvas.getContext('2d');
    const src = sctx.getImageData(0, 0, w, h).data;
    const out = document.createElement('canvas');
    out.width = w; out.height = h;
    const dctx = out.getContext('2d');
    const img = dctx.createImageData(w, h);
    const dst = img.data;
    const str = strength != null ? strength : 2.5;
    const sample = (x, y) => {
      const xx = (x + w) % w, yy = (y + h) % h;
      return src[(yy * w + xx) * 4] / 255;
    };
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const tl = sample(x - 1, y - 1), t = sample(x, y - 1), tr = sample(x + 1, y - 1);
        const l = sample(x - 1, y), r = sample(x + 1, y);
        const bl = sample(x - 1, y + 1), b = sample(x, y + 1), br = sample(x + 1, y + 1);
        const dx = (tr + 2 * r + br) - (tl + 2 * l + bl);
        const dy = (bl + 2 * b + br) - (tl + 2 * t + tr);
        let nx = -dx * str, ny = -dy * str, nz = 1.0;
        const inv = 1 / Math.sqrt(nx * nx + ny * ny + nz * nz);
        const idx = (y * w + x) * 4;
        dst[idx]     = Math.round((nx * inv * 0.5 + 0.5) * 255);
        dst[idx + 1] = Math.round((ny * inv * 0.5 + 0.5) * 255);
        dst[idx + 2] = Math.round((nz * inv * 0.5 + 0.5) * 255);
        dst[idx + 3] = 255;
      }
    }
    dctx.putImageData(img, 0, 0);
    return out;
  }

  function hexToRgb(hex) {
    const c = new THREE.Color(hex);
    return [Math.round(c.r * 255), Math.round(c.g * 255), Math.round(c.b * 255)];
  }

  // Deterministic PRNG so textures look crisp & repeatable
  function rng(seed) {
    let s = seed >>> 0;
    return () => {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }

  const textures = {
    asphalt: function(opts) {
      opts = opts || {};
      const rx = opts.rx || 1, ry = opts.ry || 6, aniso = opts.aniso || 4;
      const r = rng(42);
      const hCan = makeCanvas(256, 256, (ctx, w, h) => {
        ctx.fillStyle = '#808080'; ctx.fillRect(0, 0, w, h);
        for (let i = 0; i < 6500; i++) {
          const v = 70 + Math.floor(r() * 120);
          ctx.fillStyle = 'rgb(' + v + ',' + v + ',' + v + ')';
          const sz = r() < 0.8 ? 1.6 : 2.8;
          ctx.fillRect(r() * w, r() * h, sz, sz);
        }
        // Subtle tar streaks
        ctx.strokeStyle = 'rgba(40,40,40,0.4)';
        for (let i = 0; i < 6; i++) {
          ctx.lineWidth = 1 + r() * 2;
          ctx.beginPath();
          let x = r() * w, y = 0;
          ctx.moveTo(x, y);
          while (y < h) { y += 30; x += (r() - 0.5) * 20; ctx.lineTo(x, y); }
          ctx.stroke();
        }
      });
      const colCan = makeCanvas(256, 256, (ctx, w, h) => {
        ctx.fillStyle = opts.base || '#2f343c'; ctx.fillRect(0, 0, w, h);
        const r2 = rng(42);
        for (let i = 0; i < 7500; i++) {
          const d = Math.floor((r2() - 0.5) * 34);
          const base = opts.dark ? 38 : 54;
          const v = Math.max(12, Math.min(110, base + d));
          ctx.fillStyle = 'rgba(' + v + ',' + (v + 2) + ',' + (v + 5) + ',0.65)';
          ctx.fillRect(r2() * w, r2() * h, 1.8, 1.8);
        }
        if (opts.lanes) {
          // Tire wear strips
          ctx.fillStyle = 'rgba(15,18,24,0.22)';
          const laneW = w / opts.lanes;
          for (let l = 0; l < opts.lanes; l++) {
            const cx = laneW * (l + 0.5);
            ctx.fillRect(cx - laneW * 0.24, 0, laneW * 0.14, h);
            ctx.fillRect(cx + laneW * 0.10, 0, laneW * 0.14, h);
          }
          // Solid outer shoulders
          ctx.fillStyle = '#f8fafc';
          ctx.fillRect(5, 0, 5, h);
          ctx.fillRect(w - 10, 0, 5, h);
          // Dashed inner lanes
          ctx.fillStyle = '#f1f5f9';
          for (let l = 1; l < opts.lanes; l++) {
            const lx = laneW * l - 2;
            ctx.fillRect(lx, 18, 4, 88);
            ctx.fillRect(lx, 146, 4, 88);
          }
        }
      });
      const rghCan = makeCanvas(256, 256, (ctx, w, h) => {
        ctx.fillStyle = '#c8c8c8'; ctx.fillRect(0, 0, w, h);
        const r3 = rng(99);
        for (let i = 0; i < 40; i++) {
          ctx.fillStyle = r3() > 0.5 ? 'rgba(110,110,110,0.3)' : 'rgba(235,235,235,0.25)';
          ctx.beginPath(); ctx.ellipse(r3() * w, r3() * h, 18 + r3() * 42, 12 + r3() * 35, 0, 0, Math.PI * 2); ctx.fill();
        }
        if (opts.lanes) {
          ctx.fillStyle = 'rgba(85,85,85,0.45)';
          const laneW = w / opts.lanes;
          for (let l = 0; l < opts.lanes; l++) {
            ctx.fillRect(laneW * (l + 0.5) - laneW * 0.24, 0, laneW * 0.14, h);
            ctx.fillRect(laneW * (l + 0.5) + laneW * 0.10, 0, laneW * 0.14, h);
          }
        }
      });
      return {
        map: setupTex(colCan, rx, ry, true, aniso),
        normalMap: setupTex(heightToNormalCanvas(hCan, 2.2), rx, ry, false, aniso),
        roughnessMap: setupTex(rghCan, rx, ry, false, aniso)
      };
    },

    tiles: function(colorA, colorB, grout, cols, rows, rx, ry) {
      cols = cols || 4; rows = rows || 4;
      const w = 256, h = 256;
      const tw = w / cols, th = h / rows;
      const r = rng(7);
      const colCan = makeCanvas(w, h, (ctx) => {
        ctx.fillStyle = grout || '#94a3b8'; ctx.fillRect(0, 0, w, h);
        for (let y = 0; y < rows; y++) {
          for (let x = 0; x < cols; x++) {
            ctx.fillStyle = ((x + y) % 2 === 0) ? (colorA || '#e2e8f0') : (colorB || '#cbd5e1');
            ctx.fillRect(x * tw + 2, y * th + 2, tw - 4, th - 4);
            // Subtle speckle sheen
            ctx.fillStyle = 'rgba(255,255,255,' + (0.04 + r() * 0.08).toFixed(2) + ')';
            ctx.fillRect(x * tw + 4, y * th + 4, tw - 8, (th - 8) * 0.4);
          }
        }
      });
      const hCan = makeCanvas(w, h, (ctx) => {
        ctx.fillStyle = '#303030'; ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = '#dcdcdc';
        for (let y = 0; y < rows; y++) {
          for (let x = 0; x < cols; x++) {
            ctx.fillRect(x * tw + 3, y * th + 3, tw - 6, th - 6);
          }
        }
      });
      const rghCan = makeCanvas(w, h, (ctx) => {
        ctx.fillStyle = '#d0d0d0'; ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = '#303030';
        for (let y = 0; y < rows; y++) {
          for (let x = 0; x < cols; x++) {
            ctx.fillRect(x * tw + 3, y * th + 3, tw - 6, th - 6);
          }
        }
      });
      return {
        map: setupTex(colCan, rx || 2, ry || 2, true),
        normalMap: setupTex(heightToNormalCanvas(hCan, 2.0), rx || 2, ry || 2, false),
        roughnessMap: setupTex(rghCan, rx || 2, ry || 2, false)
      };
    },

    brushedMetal: function(baseHex, rx, ry) {
      const r = rng(19);
      const colCan = makeCanvas(256, 256, (ctx, w, h) => {
        ctx.fillStyle = baseHex || '#cbd5e1'; ctx.fillRect(0, 0, w, h);
        for (let y = 0; y < h; y++) {
          const a = (r() - 0.5) * 0.14;
          ctx.fillStyle = a > 0 ? 'rgba(255,255,255,' + a + ')' : 'rgba(15,23,42,' + (-a) + ')';
          ctx.fillRect(0, y, w, 1);
        }
      });
      const rghCan = makeCanvas(256, 256, (ctx, w, h) => {
        ctx.fillStyle = '#555'; ctx.fillRect(0, 0, w, h);
        for (let y = 0; y < h; y += 2) {
          const v = 50 + Math.floor(r() * 55);
          ctx.fillStyle = 'rgb(' + v + ',' + v + ',' + v + ')';
          ctx.fillRect(0, y, w, 2);
        }
      });
      return {
        map: setupTex(colCan, rx || 1, ry || 1, true),
        roughnessMap: setupTex(rghCan, rx || 1, ry || 1, false),
        bumpMap: setupTex(rghCan, rx || 1, ry || 1, false)
      };
    },

    corrugated: function(baseHex, rustHex, rx, ry) {
      const r = rng(55);
      const colCan = makeCanvas(256, 256, (ctx, w, h) => {
        ctx.fillStyle = baseHex || '#64748b'; ctx.fillRect(0, 0, w, h);
        for (let x = 0; x < w; x++) {
          const wave = Math.sin(x / w * Math.PI * 2 * 14);
          const v = wave > 0 ? 'rgba(255,255,255,' + (wave * 0.14) + ')' : 'rgba(0,0,0,' + (-wave * 0.22) + ')';
          ctx.fillStyle = v; ctx.fillRect(x, 0, 1, h);
        }
        if (rustHex) {
          for (let i = 0; i < 16; i++) {
            ctx.fillStyle = rustHex; ctx.globalAlpha = 0.22 + r() * 0.2;
            ctx.beginPath(); ctx.ellipse(r() * w, r() * h, 10 + r() * 26, 4 + r() * 14, 0, 0, Math.PI * 2); ctx.fill();
          }
          ctx.globalAlpha = 1;
        }
      });
      const hCan = makeCanvas(256, 256, (ctx, w, h) => {
        for (let x = 0; x < w; x++) {
          const v = Math.round((Math.sin(x / w * Math.PI * 2 * 14) * 0.5 + 0.5) * 255);
          ctx.fillStyle = 'rgb(' + v + ',' + v + ',' + v + ')';
          ctx.fillRect(x, 0, 1, h);
        }
      });
      return {
        map: setupTex(colCan, rx || 2, ry || 1, true),
        normalMap: setupTex(heightToNormalCanvas(hCan, 3.0), rx || 2, ry || 1, false)
      };
    },

    roofTiles: function(baseHex, rx, ry) {
      const r = rng(101);
      const colCan = makeCanvas(256, 256, (ctx, w, h) => {
        ctx.fillStyle = baseHex || '#b45309'; ctx.fillRect(0, 0, w, h);
        const rows = 8, cols = 10, rh = h / rows, cw = w / cols;
        for (let y = 0; y < rows; y++) {
          for (let x = 0; x < cols; x++) {
            const ox = (y % 2) * (cw * 0.5);
            const g = ctx.createLinearGradient(x * cw + ox, y * rh, x * cw + ox, (y + 1) * rh);
            g.addColorStop(0, 'rgba(255,215,175,0.28)');
            g.addColorStop(0.75, 'rgba(0,0,0,0.05)');
            g.addColorStop(1, 'rgba(25,10,0,0.45)');
            ctx.fillStyle = g;
            ctx.fillRect((x * cw + ox) % w, y * rh, cw - 1, rh);
            if (r() < 0.25) {
              ctx.fillStyle = 'rgba(0,0,0,0.08)';
              ctx.fillRect((x * cw + ox) % w, y * rh, cw, rh);
            }
          }
        }
      });
      const hCan = makeCanvas(256, 256, (ctx, w, h) => {
        const rows = 8, cols = 10, rh = h / rows, cw = w / cols;
        for (let y = 0; y < rows; y++) {
          for (let x = 0; x < cols; x++) {
            const ox = (y % 2) * (cw * 0.5);
            const g = ctx.createLinearGradient(x * cw, y * rh, x * cw, (y + 1) * rh);
            g.addColorStop(0, '#404040');
            g.addColorStop(0.85, '#efefef');
            g.addColorStop(1, '#202020');
            ctx.fillStyle = g;
            ctx.fillRect((x * cw + ox) % w, y * rh, cw - 1, rh);
          }
        }
      });
      return {
        map: setupTex(colCan, rx || 2, ry || 2, true),
        normalMap: setupTex(heightToNormalCanvas(hCan, 2.8), rx || 2, ry || 2, false)
      };
    },

    wood: function(baseHex, darkHex, rx, ry) {
      const r = rng(22);
      const colCan = makeCanvas(256, 256, (ctx, w, h) => {
        ctx.fillStyle = baseHex || '#a16207'; ctx.fillRect(0, 0, w, h);
        for (let y = 0; y < h; y++) {
          const n = Math.sin(y * 0.14) * 0.5 + 0.5;
          ctx.fillStyle = darkHex || '#713f12';
          ctx.globalAlpha = 0.08 + n * 0.16 + r() * 0.08;
          ctx.fillRect(0, y, w, 1);
        }
        ctx.globalAlpha = 0.45;
        ctx.fillStyle = '#3f2305';
        for (let i = 1; i < 4; i++) ctx.fillRect(0, i * (h / 4), w, 2);
        ctx.globalAlpha = 1;
      });
      const hCan = makeCanvas(256, 256, (ctx, w, h) => {
        ctx.fillStyle = '#c8c8c8'; ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = '#333';
        for (let i = 1; i < 4; i++) ctx.fillRect(0, i * (h / 4), w, 3);
      });
      return {
        map: setupTex(colCan, rx || 1, ry || 1, true),
        normalMap: setupTex(heightToNormalCanvas(hCan, 2.2), rx || 1, ry || 1, false)
      };
    },

    grass: function(baseHex, rx, ry) {
      const r = rng(73);
      const colCan = makeCanvas(256, 256, (ctx, w, h) => {
        ctx.fillStyle = baseHex || '#3f7a38'; ctx.fillRect(0, 0, w, h);
        for (let i = 0; i < 4800; i++) {
          const shade = r();
          ctx.fillStyle = shade < 0.33 ? 'rgba(30,75,28,0.45)' : shade < 0.66 ? 'rgba(90,155,60,0.38)' : 'rgba(130,185,72,0.3)';
          ctx.fillRect(r() * w, r() * h, 2, 5);
        }
      });
      const hCan = makeCanvas(256, 256, (ctx, w, h) => {
        ctx.fillStyle = '#808080'; ctx.fillRect(0, 0, w, h);
        for (let i = 0; i < 2000; i++) {
          const v = 80 + Math.floor(r() * 140);
          ctx.fillStyle = 'rgb(' + v + ',' + v + ',' + v + ')';
          ctx.fillRect(r() * w, r() * h, 2, 4);
        }
      });
      return {
        map: setupTex(colCan, rx || 4, ry || 4, true),
        bumpMap: setupTex(hCan, rx || 4, ry || 4, false)
      };
    },

    concrete: function(baseHex, hazardStripes, rx, ry) {
      const r = rng(31);
      const colCan = makeCanvas(256, 256, (ctx, w, h) => {
        ctx.fillStyle = baseHex || '#94a3b8'; ctx.fillRect(0, 0, w, h);
        for (let i = 0; i < 2200; i++) {
          const v = Math.floor(110 + r() * 80);
          ctx.fillStyle = 'rgba(' + v + ',' + v + ',' + v + ',0.2)';
          ctx.fillRect(r() * w, r() * h, 3, 3);
        }
        if (hazardStripes) {
          ctx.fillStyle = '#facc15';
          for (let i = -h; i < w + h; i += 48) {
            ctx.beginPath();
            ctx.moveTo(i, 0); ctx.lineTo(i + 24, 0);
            ctx.lineTo(i + 24 - h * 0.4, h); ctx.lineTo(i - h * 0.4, h);
            ctx.closePath(); ctx.fill();
          }
          ctx.fillStyle = 'rgba(15,23,42,0.75)';
          ctx.fillRect(0, h * 0.72, w, h * 0.28);
        }
      });
      return { map: setupTex(colCan, rx || 1, ry || 1, true) };
    },

    buildingFacade: function(opts) {
      opts = opts || {};
      const r = rng(opts.seed || 123);
      const colCan = makeCanvas(256, 512, (ctx, w, h) => {
        ctx.fillStyle = opts.wall || '#1e293b'; ctx.fillRect(0, 0, w, h);
        const cols = opts.cols || 8, rows = opts.rows || 22;
        const cw = w / cols, rh = h / rows;
        for (let y = 1; y < rows - 1; y++) {
          for (let x = 0; x < cols; x++) {
            const lit = r() < (opts.litChance || 0.45);
            if (lit) {
              const warm = r() < 0.65;
              ctx.fillStyle = warm ? (r() < 0.5 ? '#fde68a' : '#fed7aa') : '#bae6fd';
            } else {
              ctx.fillStyle = opts.darkWin || '#0f172a';
            }
            ctx.fillRect(x * cw + 4, y * rh + 4, cw - 8, rh - 8);
          }
        }
        // Subtle vertical glass sheen
        const grad = ctx.createLinearGradient(0, 0, w, h);
        grad.addColorStop(0, 'rgba(255,255,255,0.12)');
        grad.addColorStop(0.5, 'rgba(255,255,255,0)');
        grad.addColorStop(1, 'rgba(0,0,0,0.2)');
        ctx.fillStyle = grad; ctx.fillRect(0, 0, w, h);
      });
      const emCan = makeCanvas(256, 512, (ctx, w, h) => {
        ctx.fillStyle = '#000'; ctx.fillRect(0, 0, w, h);
        const r2 = rng(opts.seed || 123);
        const cols = opts.cols || 8, rows = opts.rows || 22;
        const cw = w / cols, rh = h / rows;
        for (let y = 1; y < rows - 1; y++) {
          for (let x = 0; x < cols; x++) {
            const lit = r2() < (opts.litChance || 0.45);
            if (lit) {
              ctx.fillStyle = r2() < 0.65 ? '#f59e0b' : '#38bdf8';
              ctx.fillRect(x * cw + 4, y * rh + 4, cw - 8, rh - 8);
            }
          }
        }
      });
      return {
        map: setupTex(colCan, 1, 1, true),
        emissiveMap: setupTex(emCan, 1, 1, true)
      };
    },

    sign: function(lines, opts) {
      opts = opts || {};
      const w = opts.w || 512, h = opts.h || 192;
      const c = makeCanvas(w, h, (ctx) => {
        const bg = opts.bg || '#dc2626';
        ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
        if (opts.bg2) {
          const g = ctx.createLinearGradient(0, 0, 0, h);
          g.addColorStop(0, bg); g.addColorStop(1, opts.bg2);
          ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
        }
        if (opts.border) {
          ctx.strokeStyle = opts.border;
          ctx.lineWidth = opts.borderW || 10;
          ctx.strokeRect(10, 10, w - 20, h - 20);
        }
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const list = Array.isArray(lines) ? lines : [lines];
        const total = list.length;
        list.forEach((ln, i) => {
          const item = typeof ln === 'string' ? { text: ln } : ln;
          const size = item.size || Math.floor(h / (total + 1.1));
          ctx.font = (item.weight || '900') + ' ' + size + 'px system-ui, -apple-system, sans-serif';
          ctx.fillStyle = item.color || opts.color || '#ffffff';
          const y = h / (total + 1) * (i + 1) + (item.dy || 0);
          if (item.shadow) {
            ctx.shadowColor = 'rgba(0,0,0,0.45)';
            ctx.shadowBlur = 8; ctx.shadowOffsetY = 3;
          } else { ctx.shadowBlur = 0; }
          ctx.fillText(item.text, w / 2, y, w - 36);
        });
      });
      const tex = new THREE.CanvasTexture(c);
      tex.encoding = THREE.sRGBEncoding;
      tex.anisotropy = 4;
      return tex;
    },

    planet: function(style) {
      const r = rng(style === 'lava' ? 11 : style === 'ice' ? 22 : style === 'gas' ? 33 : 44);
      const c = makeCanvas(512, 256, (ctx, w, h) => {
        if (style === 'gas') {
          const g = ctx.createLinearGradient(0, 0, 0, h);
          g.addColorStop(0, '#312e81'); g.addColorStop(0.2, '#7c3aed');
          g.addColorStop(0.4, '#f59e0b'); g.addColorStop(0.55, '#fde68a');
          g.addColorStop(0.75, '#ea580c'); g.addColorStop(1, '#1e1b4b');
          ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
          for (let i = 0; i < 65; i++) {
            ctx.fillStyle = r() < 0.5 ? 'rgba(255,255,255,0.12)' : 'rgba(15,23,42,0.14)';
            ctx.fillRect(0, r() * h, w, 2 + r() * 9);
          }
          ctx.fillStyle = 'rgba(220,38,38,0.45)';
          ctx.beginPath(); ctx.ellipse(w * 0.62, h * 0.58, 38, 18, 0, 0, Math.PI * 2); ctx.fill();
        } else if (style === 'lava') {
          ctx.fillStyle = '#291512'; ctx.fillRect(0, 0, w, h);
          for (let i = 0; i < 90; i++) {
            ctx.fillStyle = r() < 0.5 ? '#ea580c' : '#fbbf24';
            ctx.globalAlpha = 0.25 + r() * 0.45;
            ctx.beginPath(); ctx.ellipse(r() * w, r() * h, 6 + r() * 26, 3 + r() * 14, r() * 3, 0, Math.PI * 2); ctx.fill();
          }
          ctx.globalAlpha = 1;
        } else if (style === 'ice') {
          const g = ctx.createLinearGradient(0, 0, 0, h);
          g.addColorStop(0, '#e0f2fe'); g.addColorStop(0.5, '#38bdf8'); g.addColorStop(1, '#0284c7');
          ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
          for (let i = 0; i < 55; i++) {
            ctx.fillStyle = 'rgba(255,255,255,' + (0.15 + r() * 0.35) + ')';
            ctx.beginPath(); ctx.ellipse(r() * w, r() * h, 14 + r() * 38, 8 + r() * 16, r() * 3, 0, Math.PI * 2); ctx.fill();
          }
        } else {
          const g = ctx.createLinearGradient(0, 0, 0, h);
          g.addColorStop(0, '#0284c7'); g.addColorStop(0.5, '#0ea5e9'); g.addColorStop(1, '#0369a1');
          ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
          for (let i = 0; i < 32; i++) {
            ctx.fillStyle = r() < 0.7 ? '#22c55e' : '#eab308';
            ctx.beginPath(); ctx.ellipse(r() * w, 25 + r() * (h - 50), 16 + r() * 44, 12 + r() * 26, r() * 3, 0, Math.PI * 2); ctx.fill();
          }
          ctx.fillStyle = 'rgba(255,255,255,0.45)';
          for (let i = 0; i < 18; i++) {
            ctx.beginPath(); ctx.ellipse(r() * w, r() * h, 28 + r() * 50, 5 + r() * 10, 0, 0, Math.PI * 2); ctx.fill();
          }
        }
      });
      const t = new THREE.CanvasTexture(c);
      t.encoding = THREE.sRGBEncoding;
      return t;
    },

    radialGlow: function(innerHex, outerHex) {
      const c = makeCanvas(128, 128, (ctx, w, h) => {
        const g = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
        g.addColorStop(0, innerHex || 'rgba(255,255,255,1)');
        g.addColorStop(0.35, outerHex || 'rgba(255,220,150,0.45)');
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
      });
      const t = new THREE.CanvasTexture(c);
      t.encoding = THREE.sRGBEncoding;
      return t;
    },

    blobShadow: function() {
      const c = makeCanvas(64, 64, (ctx, w, h) => {
        const g = ctx.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w / 2);
        g.addColorStop(0, 'rgba(0,0,0,0.48)');
        g.addColorStop(0.65, 'rgba(0,0,0,0.18)');
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
      });
      return new THREE.CanvasTexture(c);
    }
  };

  // --- Procedural GLSL Sky Dome ---
  function createSkyDome(scene, opts) {
    opts = opts || {};
    const sunDir = (opts.sunDir || new THREE.Vector3(0.4, 0.28, -0.85)).clone().normalize();
    const mat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        topColor: { value: new THREE.Color(opts.top != null ? opts.top : 0x1d4ed8) },
        midColor: { value: new THREE.Color(opts.mid != null ? opts.mid : 0x60a5fa) },
        horizonColor: { value: new THREE.Color(opts.horizon != null ? opts.horizon : 0xffe4b5) },
        groundColor: { value: new THREE.Color(opts.ground != null ? opts.ground : 0x334155) },
        sunColor: { value: new THREE.Color(opts.sunColor != null ? opts.sunColor : 0xfff7ed) },
        sunDir: { value: sunDir },
        sunPower: { value: opts.sunPower != null ? opts.sunPower : 140.0 },
        time: { value: 0 },
        cloudiness: { value: opts.cloudiness != null ? opts.cloudiness : 0.35 }
      },
      vertexShader: [
        'varying vec3 vWorldPos;',
        'void main() {',
        '  vec4 wp = modelMatrix * vec4(position, 1.0);',
        '  vWorldPos = wp.xyz;',
        '  gl_Position = projectionMatrix * viewMatrix * wp;',
        '}'
      ].join('\n'),
      fragmentShader: [
        'uniform vec3 topColor, midColor, horizonColor, groundColor, sunColor, sunDir;',
        'uniform float sunPower, time, cloudiness;',
        'varying vec3 vWorldPos;',
        'float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }',
        'float noise(vec2 p){ vec2 i = floor(p); vec2 f = fract(p); f = f*f*(3.0-2.0*f);',
        '  return mix(mix(hash(i), hash(i+vec2(1.0,0.0)), f.x), mix(hash(i+vec2(0.0,1.0)), hash(i+vec2(1.0,1.0)), f.x), f.y); }',
        'void main() {',
        '  vec3 dir = normalize(vWorldPos);',
        '  float h = dir.y;',
        '  vec3 col = h >= 0.0',
        '    ? mix(mix(horizonColor, midColor, smoothstep(0.0, 0.28, h)), topColor, smoothstep(0.22, 0.85, h))',
        '    : mix(horizonColor, groundColor, smoothstep(0.0, -0.25, h));',
        '  float sunAmt = max(dot(dir, sunDir), 0.0);',
        '  col += sunColor * pow(sunAmt, sunPower) * 1.4;',
        '  col += sunColor * pow(sunAmt, 10.0) * 0.28;',
        '  if (h > 0.04 && cloudiness > 0.01) {',
        '    vec2 uv = dir.xz / (h + 0.18) * 1.8 + vec2(time * 0.015, 0.0);',
        '    float n = noise(uv) * 0.6 + noise(uv * 2.3 + 4.2) * 0.4;',
        '    float cl = smoothstep(0.54, 0.82, n) * smoothstep(0.04, 0.25, h) * cloudiness;',
        '    col = mix(col, mix(vec3(1.0), sunColor, 0.35), cl);',
        '  }',
        '  gl_FragColor = vec4(col, 1.0);',
        '}'
      ].join('\n')
    });
    const dome = new THREE.Mesh(new THREE.SphereGeometry(opts.radius || 320, 32, 20), mat);
    dome.renderOrder = -10;
    scene.add(dome);
    return {
      mesh: dome,
      uniforms: mat.uniforms,
      update: function(t) { mat.uniforms.time.value = t; }
    };
  }

  // --- Procedural PMREM Environment Map (True Metallic/Glossy Reflections!) ---
  function createEnvMap(renderer, opts) {
    opts = opts || {};
    try {
      const pmrem = new THREE.PMREMGenerator(renderer);
      pmrem.compileEquirectangularShader();
      const envScene = new THREE.Scene();
      const skyGeo = new THREE.SphereGeometry(40, 24, 16);
      const skyMat = new THREE.ShaderMaterial({
        side: THREE.BackSide,
        uniforms: {
          top: { value: new THREE.Color(opts.top != null ? opts.top : 0x38bdf8) },
          mid: { value: new THREE.Color(opts.horizon != null ? opts.horizon : 0xfde68a) },
          bot: { value: new THREE.Color(opts.ground != null ? opts.ground : 0x1e293b) }
        },
        vertexShader: 'varying vec3 vp; void main(){ vp = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
        fragmentShader: 'uniform vec3 top, mid, bot; varying vec3 vp; void main(){ float h = normalize(vp).y; vec3 c = h > 0.0 ? mix(mid, top, smoothstep(0.0,0.75,h)) : mix(mid, bot, smoothstep(0.0,-0.4,h)); gl_FragColor = vec4(c, 1.0); }'
      });
      envScene.add(new THREE.Mesh(skyGeo, skyMat));
      // Softbox highlight panels for crisp specular edges
      const addPanel = (color, x, y, z, sx, sy) => {
        const m = new THREE.Mesh(new THREE.PlaneGeometry(sx, sy), new THREE.MeshBasicMaterial({ color: color, side: THREE.DoubleSide }));
        m.position.set(x, y, z);
        m.lookAt(0, 0, 0);
        envScene.add(m);
      };
      addPanel(opts.sunColor != null ? opts.sunColor : 0xfff8dc, 12, 16, 10, 12, 8);
      addPanel(0xbae6fd, -14, 10, -8, 10, 6);
      addPanel(0xffffff, 0, 20, -4, 14, 6);
      const rt = pmrem.fromScene(envScene, 0.04);
      pmrem.dispose();
      return rt.texture;
    } catch (e) {
      return null;
    }
  }

  // --- Geometry Builders ---
  const geo = {
    roundedBox: function(w, h, d, r, seg) {
      const rr = Math.min(r || 0.08, w * 0.4, h * 0.4, d * 0.4);
      const shape = new THREE.Shape();
      const x = -w / 2 + rr, y = -h / 2 + rr, ww = w - rr * 2, hh = h - rr * 2;
      shape.moveTo(x, y - rr);
      shape.lineTo(x + ww, y - rr);
      shape.quadraticCurveTo(x + ww + rr, y - rr, x + ww + rr, y);
      shape.lineTo(x + ww + rr, y + hh);
      shape.quadraticCurveTo(x + ww + rr, y + hh + rr, x + ww, y + hh + rr);
      shape.lineTo(x, y + hh + rr);
      shape.quadraticCurveTo(x - rr, y + hh + rr, x - rr, y + hh);
      shape.lineTo(x - rr, y);
      shape.quadraticCurveTo(x - rr, y - rr, x, y - rr);
      const depth = Math.max(0.01, d - rr * 2);
      const g = new THREE.ExtrudeGeometry(shape, {
        depth: depth,
        bevelEnabled: true,
        bevelSegments: seg || 2,
        steps: 1,
        bevelSize: rr * 0.7,
        bevelThickness: rr
      });
      g.center();
      return g;
    },

    createWheel: function(radius, width, rimColor) {
      const g = new THREE.Group();
      const tire = new THREE.Mesh(
        new THREE.CylinderGeometry(radius, radius, width, 18),
        new THREE.MeshStandardMaterial({ color: 0x181c22, roughness: 0.9, metalness: 0.05 })
      );
      tire.rotation.z = Math.PI / 2;
      tire.castShadow = true;
      g.add(tire);
      const rim = new THREE.Mesh(
        new THREE.CylinderGeometry(radius * 0.62, radius * 0.62, width + 0.02, 12),
        new THREE.MeshStandardMaterial({ color: rimColor || 0xd1d5db, roughness: 0.25, metalness: 0.85 })
      );
      rim.rotation.z = Math.PI / 2;
      g.add(rim);
      const hub = new THREE.Mesh(
        new THREE.BoxGeometry(width + 0.035, radius * 0.95, radius * 0.14),
        new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.35, metalness: 0.7 })
      );
      g.add(hub);
      return g;
    },

    createPalmTree: function(height) {
      const h = height || 6;
      const g = new THREE.Group();
      const trunkMat = new THREE.MeshStandardMaterial({ color: 0x7c5333, roughness: 0.92 });
      const segs = 6;
      let cx = 0, cy = 0;
      for (let i = 0; i < segs; i++) {
        const t = i / segs;
        const sh = h / segs * 1.08;
        const rBot = 0.26 * (1 - t * 0.45);
        const rTop = 0.26 * (1 - (t + 1 / segs) * 0.45);
        const seg = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, sh, 7), trunkMat);
        seg.position.set(cx + Math.sin(t * 1.4) * 0.12, cy + sh * 0.5, 0);
        seg.rotation.z = -Math.cos(t * 1.4) * 0.09;
        seg.castShadow = true;
        g.add(seg);
        cx += Math.sin(t * 1.4) * 0.14;
        cy += h / segs;
      }
      const frondMat = new THREE.MeshStandardMaterial({ color: 0x2f8540, roughness: 0.7, side: THREE.DoubleSide });
      const crown = new THREE.Group();
      crown.position.set(cx, cy, 0);
      const fCount = 7;
      for (let i = 0; i < fCount; i++) {
        const a = (i / fCount) * Math.PI * 2;
        const fg = new THREE.Group();
        fg.rotation.y = a;
        const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.55, 2.7, 4), frondMat);
        leaf.scale.set(0.75, 1, 0.16);
        leaf.position.set(0, 0.05, 1.28);
        leaf.rotation.x = Math.PI / 2 + 0.36;
        leaf.castShadow = true;
        fg.add(leaf);
        crown.add(fg);
      }
      // Coconuts
      const nutMat = new THREE.MeshStandardMaterial({ color: 0x4d7c0f, roughness: 0.7 });
      for (let i = 0; i < 3; i++) {
        const nut = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), nutMat);
        nut.position.set(Math.cos(i * 2.1) * 0.22, -0.18, Math.sin(i * 2.1) * 0.22);
        crown.add(nut);
      }
      g.add(crown);
      g.userData.crown = crown;
      return g;
    },

    createHuman: function(opts) {
      opts = opts || {};
      const g = new THREE.Group();
      const skin = new THREE.MeshStandardMaterial({ color: opts.skin || 0xd69f7e, roughness: 0.65 });
      const shirt = new THREE.MeshStandardMaterial({ color: opts.shirt || 0x2563eb, roughness: 0.6 });
      const pants = new THREE.MeshStandardMaterial({ color: opts.pants || 0x1e293b, roughness: 0.75 });
      const shoeMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.6 });

      // Legs
      const legL = new THREE.Group(); legL.position.set(-0.11, 0.56, 0);
      const lMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.065, 0.5, 8), pants);
      lMesh.position.y = -0.25; lMesh.castShadow = true; legL.add(lMesh);
      const sL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.09, 0.24), shoeMat);
      sL.position.set(0, -0.51, 0.05); legL.add(sL);
      g.add(legL);

      const legR = legL.clone(); legR.position.x = 0.11; g.add(legR);

      // Torso
      const torso = new THREE.Mesh(geo.roundedBox(0.42, 0.54, 0.26, 0.07, 1), shirt);
      torso.position.y = 0.84; torso.castShadow = true;
      g.add(torso);

      // Apron or vest
      if (opts.apron) {
        const ap = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.56, 0.04), new THREE.MeshStandardMaterial({ color: opts.apron, roughness: 0.5 }));
        ap.position.set(0, 0.74, 0.14); g.add(ap);
      }

      // Arms
      const armL = new THREE.Group(); armL.position.set(-0.27, 1.05, 0);
      const aMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.055, 0.44, 8), shirt);
      aMesh.position.y = -0.2; aMesh.castShadow = true; armL.add(aMesh);
      const hand = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), skin);
      hand.position.y = -0.43; armL.add(hand);
      g.add(armL);

      const armR = armL.clone(); armR.position.x = 0.27; g.add(armR);

      // Head
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.19, 14, 12), skin);
      head.position.y = 1.32; head.castShadow = true;
      g.add(head);

      // Eyes
      const eyeMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });
      const eL = new THREE.Mesh(new THREE.SphereGeometry(0.022, 6, 6), eyeMat);
      eL.position.set(-0.065, 1.34, 0.168); g.add(eL);
      const eR = eL.clone(); eR.position.x = 0.065; g.add(eR);

      // Hair / Hat / Helmet
      if (opts.hat === 'helmet') {
        const hMesh = new THREE.Mesh(
          new THREE.SphereGeometry(0.22, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.58),
          new THREE.MeshStandardMaterial({ color: opts.hatColor || 0xfacc15, roughness: 0.25, metalness: 0.2 })
        );
        hMesh.position.y = 1.35; g.add(hMesh);
        const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.25, 0.04, 12), new THREE.MeshStandardMaterial({ color: opts.hatColor || 0xfacc15, roughness: 0.3 }));
        brim.position.set(0, 1.33, 0.03); g.add(brim);
      } else if (opts.hat === 'chef') {
        const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.17, 0.24, 10), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.7 }));
        cap.position.y = 1.54; g.add(cap);
        const puff = new THREE.Mesh(new THREE.SphereGeometry(0.21, 10, 8), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8 }));
        puff.scale.y = 0.65; puff.position.y = 1.66; g.add(puff);
      } else if (opts.hat === 'cap') {
        const cap = new THREE.Mesh(new THREE.SphereGeometry(0.20, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.5), new THREE.MeshStandardMaterial({ color: opts.hatColor || 0xdc2626, roughness: 0.6 }));
        cap.position.y = 1.36; g.add(cap);
        const vis = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.03, 0.18), new THREE.MeshStandardMaterial({ color: opts.hatColor || 0xdc2626, roughness: 0.6 }));
        vis.position.set(0, 1.39, 0.16); g.add(vis);
      } else {
        const hair = new THREE.Mesh(new THREE.SphereGeometry(0.20, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), new THREE.MeshStandardMaterial({ color: opts.hairColor || 0x1e1b18, roughness: 0.85 }));
        hair.position.y = 1.35; g.add(hair);
      }

      // Soft drop shadow
      const sh = new THREE.Mesh(new THREE.PlaneGeometry(0.75, 0.75), new THREE.MeshBasicMaterial({ map: textures.blobShadow(), transparent: true, depthWrite: false }));
      sh.rotation.x = -Math.PI / 2; sh.position.y = 0.015;
      g.add(sh);

      g.userData.parts = { legL, legR, armL, armR, head, torso };
      g.userData.walk = function(phase, amp) {
        const a = amp != null ? amp : 0.55;
        legL.rotation.x = Math.sin(phase) * a;
        legR.rotation.x = -Math.sin(phase) * a;
        armL.rotation.x = -Math.sin(phase) * a * 0.7;
        armR.rotation.x = Math.sin(phase) * a * 0.7;
        g.position.y = Math.abs(Math.sin(phase * 2)) * 0.03;
      };
      return g;
    },

    createTruck: function(opts) {
      opts = opts || {};
      const g = new THREE.Group();
      const cabColor = opts.cabColor || 0xf59e0b;
      const boxColor = opts.boxColor || 0x1d4ed8;
      // Chassis
      const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.3, 5.4), new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.7, metalness: 0.5 }));
      chassis.position.y = 0.65; chassis.castShadow = true; g.add(chassis);
      // Cab
      const cab = new THREE.Mesh(geo.roundedBox(2.05, 1.55, 1.65, 0.14, 1), new THREE.MeshStandardMaterial({ color: cabColor, roughness: 0.28, metalness: 0.35 }));
      cab.position.set(0, 1.52, 1.75); cab.castShadow = true; g.add(cab);
      // Windshield glass
      const win = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.68, 0.06), new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.08, metalness: 0.9 }));
      win.position.set(0, 1.82, 2.57); g.add(win);
      // Bumper & headlights
      const bumper = new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.28, 0.25), new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.3, metalness: 0.8 }));
      bumper.position.set(0, 0.8, 2.62); g.add(bumper);
      const hlMat = new THREE.MeshBasicMaterial({ color: 0xfffbeb });
      [-0.72, 0.72].forEach(x => {
        const hl = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.22, 0.06), hlMat);
        hl.position.set(x, 1.12, 2.58); g.add(hl);
      });
      // Cargo box with optional slogan texture
      const sideMat = opts.slogan
        ? new THREE.MeshStandardMaterial({ map: textures.sign(opts.slogan, { bg: opts.boxBg || '#1e40af', border: '#facc15', w: 512, h: 256 }), roughness: 0.55 })
        : new THREE.MeshStandardMaterial({ color: boxColor, roughness: 0.55 });
      const bodyMat = new THREE.MeshStandardMaterial({ color: boxColor, roughness: 0.55 });
      const cargo = new THREE.Mesh(new THREE.BoxGeometry(2.18, 2.05, 3.65), [sideMat, sideMat, bodyMat, bodyMat, bodyMat, sideMat]);
      cargo.position.set(0, 1.82, -0.82); cargo.castShadow = true; cargo.receiveShadow = true;
      g.add(cargo);
      // Wheels
      const wheels = [];
      [[-1.08, 0.48, 1.75], [1.08, 0.48, 1.75], [-1.08, 0.48, -1.45], [1.08, 0.48, -1.45]].forEach(p => {
        const wh = geo.createWheel(0.48, 0.3, 0xd1d5db);
        wh.position.set(p[0], p[1], p[2]);
        g.add(wh); wheels.push(wh);
      });
      // Taillights
      const tlMat = new THREE.MeshBasicMaterial({ color: 0xff2222 });
      [-0.82, 0.82].forEach(x => {
        const tl = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.2, 0.06), tlMat);
        tl.position.set(x, 0.88, -2.66); g.add(tl);
      });
      // Optional roof amber beacon
      const beacon = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 0.18, 10), new THREE.MeshBasicMaterial({ color: 0xf59e0b }));
      beacon.position.set(0, 2.42, 1.8);
      if (opts.beacon) g.add(beacon);
      g.userData.wheels = wheels;
      g.userData.beacon = beacon;
      return g;
    }
  };

  // --- Lighting Preset Manager ---
  function setupLighting(scene, preset) {
    preset = preset || 'day';
    const cfg = {
      day:     { hemi: [0xdbeafe, 0x64748b, 1.12], sun: [0xfff4d6, 1.55, 22, 34, 20], rim: [0x7dd3fc, 0.62, -18, 16, -20], fog: [0xcfe7ff, 0.004] },
      golden:  { hemi: [0xfdba74, 0x3b2f2f, 0.72], sun: [0xffd089, 1.75, -24, 14, -40], rim: [0x93c5fd, 0.45, 20, 12, 24], fog: [0xf6b984, 0.0095] },
      kitchen: { hemi: [0xfef3c7, 0x475569, 0.9],  sun: [0xfffbeb, 1.25, 16, 26, 18], rim: [0xbae6fd, 0.5, -18, 14, -14], fog: [0x1e293b, 0.008] },
      night:   { hemi: [0x1e3a8a, 0x0f172a, 0.48], sun: [0x93c5fd, 0.65, 18, 28, 14], rim: [0xf59e0b, 0.5, -18, 10, -14], fog: [0x0c1428, 0.012] },
      studio:  { hemi: [0xe0f2fe, 0x1e293b, 0.85], sun: [0xffffff, 1.35, 12, 22, 16], rim: [0x38bdf8, 0.55, -14, 12, -14], fog: [0x0f172a, 0.011] },
      space:   { hemi: [0x60a5fa, 0x1e1b4b, 0.62], sun: [0xfff7ed, 1.5, 28, 20, 26],  rim: [0xa855f7, 0.6, -24, -10, -18], fog: null }
    }[preset] || { hemi: [0xbde0fe, 0x4b5563, 0.85], sun: [0xfff4d6, 1.35, 22, 34, 20], rim: [0x7dd3fc, 0.4, -18, 16, -20], fog: [0xcfe7ff, 0.008] };

    const hemi = new THREE.HemisphereLight(cfg.hemi[0], cfg.hemi[1], cfg.hemi[2]);
    scene.add(hemi);

    const sun = new THREE.DirectionalLight(cfg.sun[0], cfg.sun[1]);
    sun.position.set(cfg.sun[2], cfg.sun[3], cfg.sun[4]);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.camera.near = 2;
    sun.shadow.camera.far = 90;
    const d = 22;
    sun.shadow.camera.left = -d; sun.shadow.camera.right = d;
    sun.shadow.camera.top = d; sun.shadow.camera.bottom = -d;
    sun.shadow.bias = -0.00035;
    sun.shadow.normalBias = 0.025;
    scene.add(sun);

    const rim = new THREE.DirectionalLight(cfg.rim[0], cfg.rim[1]);
    rim.position.set(cfg.rim[2], cfg.rim[3], cfg.rim[4]);
    scene.add(rim);

    if (cfg.fog && !scene.fog) scene.fog = new THREE.FogExp2(cfg.fog[0], cfg.fog[1]);
    return { hemi, sun, rim };
  }

  // --- Particle & Floating Text FX Manager ---
  function createFXManager(scene, camera) {
    const particles = [];
    const geoBox = new THREE.BoxGeometry(0.14, 0.14, 0.14);
    const geoSphere = new THREE.SphereGeometry(0.14, 6, 6);
    const glowTex = textures.radialGlow('rgba(255,255,255,0.9)', 'rgba(255,255,255,0.25)');

    let shakeMag = 0;

    // Container for 3D->2D floating labels
    const labelLayer = document.createElement('div');
    labelLayer.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:25;overflow:hidden;';
    document.body.appendChild(labelLayer);
    const labels = [];

    return {
      burst: function(pos, color, count, opts) {
        opts = opts || {};
        const n = count || 12;
        const speed = opts.speed || 5;
        const g = opts.round ? geoSphere : geoBox;
        for (let i = 0; i < n; i++) {
          const mat = new THREE.MeshBasicMaterial({ color: color, transparent: true, opacity: 1 });
          const m = new THREE.Mesh(g, mat);
          m.position.copy(pos);
          const s = (opts.scale || 1) * (0.6 + Math.random() * 0.9);
          m.scale.setScalar(s);
          scene.add(m);
          particles.push({
            mesh: m,
            vel: new THREE.Vector3((Math.random() - 0.5) * speed, Math.random() * speed * 0.9 + (opts.up || 1.5), (Math.random() - 0.5) * speed),
            life: 0,
            maxLife: (opts.life || 0.65) * (0.7 + Math.random() * 0.6),
            gravity: opts.gravity != null ? opts.gravity : -9.8,
            grow: opts.grow || 0
          });
        }
      },
      steam: function(pos, count) {
        const n = count || 1;
        for (let i = 0; i < n; i++) {
          const mat = new THREE.SpriteMaterial({ map: glowTex, color: 0xf8fafc, transparent: true, opacity: 0.48, depthWrite: false });
          const sp = new THREE.Sprite(mat);
          sp.position.set(pos.x + (Math.random() - 0.5) * 0.4, pos.y, pos.z + (Math.random() - 0.5) * 0.4);
          sp.scale.setScalar(0.45 + Math.random() * 0.35);
          scene.add(sp);
          particles.push({
            mesh: sp,
            vel: new THREE.Vector3((Math.random() - 0.5) * 0.35, 1.1 + Math.random() * 0.6, (Math.random() - 0.5) * 0.35),
            life: 0,
            maxLife: 1.4 + Math.random() * 0.6,
            gravity: 0,
            grow: 0.9,
            isSprite: true
          });
        }
      },
      popup: function(worldPos, text, color) {
        const el = document.createElement('div');
        el.textContent = text;
        el.style.cssText = 'position:absolute;font-family:system-ui,-apple-system,sans-serif;font-weight:900;font-size:15px;color:' + (color || '#fde047') + ';text-shadow:0 2px 6px rgba(0,0,0,0.85);white-space:nowrap;transform:translate(-50%,-50%);transition:none;will-change:transform,opacity;';
        labelLayer.appendChild(el);
        labels.push({ el, pos: worldPos.clone(), life: 0, maxLife: 1.05 });
      },
      shake: function(amount) {
        shakeMag = Math.min(1.5, Math.max(shakeMag, amount));
      },
      getShakeOffset: function(dt) {
        if (shakeMag <= 0.002) { shakeMag = 0; return { x: 0, y: 0 }; }
        const ox = (Math.random() - 0.5) * shakeMag;
        const oy = (Math.random() - 0.5) * shakeMag;
        shakeMag *= Math.pow(0.04, dt);
        return { x: ox, y: oy };
      },
      update: function(dt) {
        for (let i = particles.length - 1; i >= 0; i--) {
          const p = particles[i];
          p.life += dt;
          if (p.life >= p.maxLife) {
            scene.remove(p.mesh);
            if (p.mesh.material) p.mesh.material.dispose();
            particles.splice(i, 1);
            continue;
          }
          const t = p.life / p.maxLife;
          p.vel.y += p.gravity * dt;
          p.mesh.position.addScaledVector(p.vel, dt);
          if (!p.isSprite) { p.mesh.rotation.x += dt * 4; p.mesh.rotation.y += dt * 3; }
          if (p.grow) p.mesh.scale.addScalar(p.grow * dt);
          p.mesh.material.opacity = (p.isSprite ? 0.48 : 1) * (1 - t);
        }
        const v = new THREE.Vector3();
        for (let i = labels.length - 1; i >= 0; i--) {
          const lb = labels[i];
          lb.life += dt;
          if (lb.life >= lb.maxLife) { lb.el.remove(); labels.splice(i, 1); continue; }
          lb.pos.y += dt * 1.15;
          v.copy(lb.pos).project(camera);
          const x = (v.x * 0.5 + 0.5) * window.innerWidth;
          const y = (-v.y * 0.5 + 0.5) * window.innerHeight;
          const t = lb.life / lb.maxLife;
          lb.el.style.left = x + 'px';
          lb.el.style.top = y + 'px';
          lb.el.style.opacity = String(1 - Math.pow(t, 1.8));
          lb.el.style.transform = 'translate(-50%,-50%) scale(' + (0.95 + Math.sin(t * Math.PI) * 0.25) + ')';
        }
      }
    };
  }

  // --- Lightweight Orbit Drag + Zoom Controller ---
  function attachOrbit(el, camera, target, opts) {
    opts = opts || {};
    let yaw = opts.yaw != null ? opts.yaw : 0.72;
    let pitch = opts.pitch != null ? opts.pitch : 0.58;
    let dist = opts.dist != null ? opts.dist : 18;
    const minDist = opts.minDist || 8, maxDist = opts.maxDist || 32;
    const minPitch = opts.minPitch || 0.22, maxPitch = opts.maxPitch || 1.25;
    let dragging = false, lx = 0, ly = 0, moved = 0;

    function updateCam(shake) {
      const cy = target.y + Math.sin(pitch) * dist;
      const hr = Math.cos(pitch) * dist;
      camera.position.set(
        target.x + Math.sin(yaw) * hr + (shake ? shake.x : 0),
        cy + (shake ? shake.y : 0),
        target.z + Math.cos(yaw) * hr
      );
      camera.lookAt(target);
    }
    el.addEventListener('pointerdown', (e) => { dragging = true; lx = e.clientX; ly = e.clientY; moved = 0; });
    window.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      const dx = e.clientX - lx, dy = e.clientY - ly;
      moved += Math.abs(dx) + Math.abs(dy);
      lx = e.clientX; ly = e.clientY;
      yaw -= dx * 0.0065;
      pitch = Math.max(minPitch, Math.min(maxPitch, pitch + dy * 0.0055));
    });
    window.addEventListener('pointerup', () => { dragging = false; });
    el.addEventListener('wheel', (e) => {
      e.preventDefault();
      dist = Math.max(minDist, Math.min(maxDist, dist + e.deltaY * 0.015));
    }, { passive: false });

    return {
      update: updateCam,
      wasDrag: () => moved > 10,
      setPreset: (y, p, d) => { yaw = y; pitch = p; dist = d; },
      zoom: (delta) => { dist = Math.max(minDist, Math.min(maxDist, dist + delta)); }
    };
  }

  global.MBGFX = { checkThree, textures, createSkyDome, createEnvMap, geo, setupLighting, createFXManager, attachOrbit };
})(window);
