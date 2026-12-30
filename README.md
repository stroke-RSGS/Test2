# Portal Game Web — MBG (Main Browser Gratis) 3D
Dikelola secara parodi oleh **Kopgab Merah Putih**.

Seluruh permainan telah **ditingkatkan ke visual WebGL 3D (Three.js r128)** lengkap dengan:
- **Procedural PBR Maps** (Albedo, Sobel Normal Map, Roughness Map) tanpa file eksternal berat
- **Procedural GLSL Sky Dome** (gradien langit, matahari Mie glow & awan bergerak)
- **PMREM Procedural Reflections** (`scene.environment`) sehingga logam stainless, kaca mobil, helm & pipa terlihat reflektif nyata
- **Web Audio API Synthesizer** (klakson, sizzle masak, stempel, cash, whoosh, chime, siren)
- **Shared Portal SDK (`shared/mbg-sdk.js`)** untuk sinkronisasi saldo Koin MBG, rekor tertinggi, tombol *Ambil Jatah*, Rank Kopgab, dan slot monetisasi iklan.

## Daftar File
```text
├── index.html                  # Portal Utama MBG (Friv Grid, Local Pride vs Antek Aseng, Ambil Jatah)
├── shared/
│   ├── mbg-sdk.js              # SDK bersama (Wallet, Leaderboard, SFX, Ad-slot hook)
│   └── three-fx.js             # Mesin tekstur PBR prosedural, shader langit, karakter, truk, partikel
├── games/
│   ├── mbg-simulator.html      # [Local Pride] Dapur Umum SPPG MBG 3D + Truk Logistik + Sidak
│   ├── kopdes-simulator.html   # [Local Pride] Koperasi Desa Merah Putih 3D + LPG 3kg + Sawah + Siang/Malam
│   ├── nyelip-tol-jakarta.html # [Local Pride] Tol Dalam Kota Golden Hour 3D + Angkot + Monas
│   ├── sling-orbit.html        # [Antek Aseng] Arcade gravitasi 3D bebas dialog
│   ├── flow-lock.html          # [Antek Aseng] Puzzle pipa neon silinder 3D bebas dialog
│   └── slipstream-dash.html    # [Antek Aseng] Runner hover-jet neon 3D bebas dialog
└── .nojekyll                   # Agar GitHub Pages menyajikan folder apa adanya
```

## Cara Upload ke GitHub Pages
1. Ekstrak seluruh isi file ZIP ini.
2. Buat repository baru di GitHub (misal `mbg-portal`).
3. Unggah seluruh isi folder (`index.html`, `shared/`, `games/`, `.nojekyll`, `README.md`) langsung ke root repository.
4. Masuk ke **Settings → Pages → Build and deployment**.
5. Pilih Branch **`main`** dan folder **`/(root)`**, lalu klik **Save**.
6. Tunggu 1–2 menit, portal langsung live di `https://USERNAME.github.io/mbg-portal/`.

## Catatan Menjalankan Lokal
- Pastikan ada koneksi internet saat pertama kali membuka game agar browser memuat `three.min.js` dari CDN (`cdnjs` dengan fallback otomatis ke `jsDelivr`).
- Jika ingin bermain tanpa internet sama sekali, unduh `three.min.js` (r128) dan simpan di `shared/three.min.js`, lalu arahkan tag `<script>` ke file tersebut.

## Siap Monetisasi Iklan
- Klik tombol **Slot Iklan** di kanan atas portal untuk melihat posisi banner (Leaderboard & Native).
- Untuk iklan *Rewarded Video* (seperti tombol **+Rp / +Modal** di simulator), sambungkan fungsi `MBG.requestRewardedAd()` di `shared/mbg-sdk.js` dengan SDK jaringan iklan pilihanmu (Google AdSense H5 Games, CrazyGames, Poki, atau GameDistribution).
