# Audit & Perbaikan Visual — Portal MBG / Kopdes

## Perubahan yang diterapkan
- Menaikkan exposure renderer pada Kopdes Simulator dan MBG Simulator agar material 3D tidak terlalu gelap.
- Memperkuat hemisphere/daylight dan rim light pada helper bersama `shared/three-fx.js`.
- Mengurangi kepadatan fog agar objek jauh tidak cepat tertutup kabut.
- Menonaktifkan perubahan sudut kamera otomatis saat layar idle. Kamera sekarang stabil sehingga objek tidak terus bergerak melintasi area pandang.
- Memperhalus bias bayangan untuk mengurangi artefak shadow acne.

## Struktur
- `index.html`: portal utama.
- `games/`: seluruh game.
- `shared/mbg-sdk.js` dan `shared/three-fx.js`: helper bersama untuk game.

## Cara menjalankan
1. Ekstrak ZIP.
2. Jalankan melalui server lokal (disarankan VS Code + Live Server), atau unggah seluruh isi folder ke GitHub Pages.
3. Buka `index.html`.
4. Pastikan folder `games` dan `shared` tetap berada di lokasi yang sama.
5. Kedua simulator 3D membutuhkan koneksi internet untuk memuat Three.js dari CDN.

## Catatan verifikasi
File JavaScript inline pada Kopdes Simulator dan MBG Simulator telah diperiksa sintaksnya dengan `node --check` setelah perubahan. Ini adalah pemeriksaan statis; hasil visual akhir tetap perlu diuji di browser pada perangkat pengguna, khususnya karena performa WebGL dan dukungan GPU berbeda-beda.
