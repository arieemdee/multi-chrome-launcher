# Multi Chrome Launcher — Panel Kelola Masjid

Aplikasi Node.js untuk membuka banyak Chrome sekaligus, di mana **setiap Chrome punya folder cache/profile sendiri**, sehingga login akun Google (YouTube dsb) untuk tiap masjid tidak akan tertukar/tercampur satu sama lain.

Tersedia 2 cara pakai:
1. **GUI web** (disarankan) — buka `http://localhost:3000`, kelola masjid lewat tombol-tombol.
2. **CLI** — jalankan `npm start`, langsung buka semua Chrome berdasarkan `config.json`.

---

## 1. Instalasi

Pastikan Node.js sudah terinstall (versi 14 ke atas), lalu:

```bash
cd multi-chrome-launcher
npm install
```

## 2. Menjalankan GUI (disarankan)

```bash
npm run gui
```

Lalu buka browser ke **http://localhost:3000**. Dari sana Anda bisa:

- **Tambah Masjid Baru** — isi nama (jadi nama folder cache) dan URL khusus (opsional).
- **Daftar Masjid** — tiap kartu = 1 masjid, ada tombol:
  - `Buka Chrome` → membuka Chrome khusus profile itu saja
  - `Ganti Nama` → ubah nama profile
  - `Hapus` → hapus dari daftar (folder cache TIDAK ikut terhapus, jadi aman)
  - checkbox `Aktif` → nonaktifkan sementara tanpa menghapus
- **Buka Semua Chrome** (tombol di kanan atas) → membuka semua profile yang aktif sekaligus.
- **Pengaturan Umum** (bisa diklik untuk buka/tutup) — atur lokasi Chrome, folder cache, URL default, dan susunan jendela.

Semua perubahan dari GUI otomatis tersimpan ke `config.json`, jadi Anda tetap bisa edit manual kapan saja kalau mau.

## 3. Menjalankan tanpa GUI (CLI langsung)

```bash
npm start
```

Ini langsung membuka semua Chrome yang `enabled: true` di `config.json`, tanpa perlu buka browser tambahan untuk GUI.

## 4. Struktur `config.json`

```jsonc
{
  "chromePath": "",               // kosongkan = auto-deteksi. Isi manual kalau perlu.
  "baseCacheDir": "./chrome-profiles",  // induk semua folder cache
  "startUrl": "https://studio.youtube.com/", // default URL saat Chrome dibuka
  "tileWindows": true,             // true = jendela otomatis disusun grid di layar
  "screenSize": { "width": 1920, "height": 1080 }, // sesuaikan resolusi layar Anda
  "windowSize": { "width": 1280, "height": 800 },  // dipakai hanya kalau tileWindows: false
  "profiles": [
    { "name": "masjid-al-falah", "enabled": true },
    { "name": "masjid-nurul-iman", "enabled": true, "url": "https://youtube.com/upload" }
  ],
  "count": 0   // alternatif: kosongkan "profiles" jadi [], isi count untuk auto profile-1..N
}
```

## 5. Tips Penting

- **Login pertama kali**: setiap folder cache baru = Chrome kosong tanpa login. Login manual satu kali ke akun Google masing-masing masjid di jendela Chrome yang sesuai. Setelah itu, sesi tersimpan otomatis di folder cache-nya — jadi kali berikutnya buka, sudah otomatis login.
- **Jangan tukar folder cache** antar masjid, karena isinya termasuk cookies/sesi login akun Google.
- Kalau Chrome tidak auto-terdeteksi (`chromePath` error), isi manual di Pengaturan Umum, contoh Windows:
  `C:\Program Files\Google\Chrome\Application\chrome.exe`
- Folder `chrome-profiles/` sebaiknya **jangan** ikut di-backup ke cloud/Git karena berisi data sesi login — sudah dimasukkan ke `.gitignore`.
- Untuk banyak masjid (10+), sesuaikan `screenSize` dengan resolusi layar asli supaya susunan grid jendela pas.

## 6. Membungkus jadi .exe (pkg)

Sudah dikonfigurasi di `package.json`. Install `pkg` (sekali saja, global):

```bash
npm install -g pkg
```

Lalu build:

```bash
npm run build
```

Hasilnya: `dist/multi-chrome-launcher.exe`. Jalankan dengan cara **taruh file `config.json` di folder yang sama dengan .exe** (kalau belum ada, akan dibuat otomatis saat pertama kali dijalankan).

Perilaku default saat `.exe` dijalankan (double-click):
- Otomatis menjalankan GUI dan membuka browser ke `http://localhost:3000`

Untuk mode CLI langsung (tanpa GUI, langsung buka semua Chrome yang aktif), jalankan lewat terminal:
```bash
multi-chrome-launcher.exe --cli
```

### Hal penting soal packaging

- **`config.json`, folder `chrome-profiles/`, dan `dist/` TIDAK ikut dibungkus ke dalam .exe** — ini disengaja. File yang dibungkus `pkg` (lewat `"assets"` di package.json) menjadi read-only di dalam .exe, padahal `config.json` harus bisa ditulis (saat Anda tambah/hapus masjid lewat GUI) dan folder cache harus bisa dibuat baru. Karena itu keduanya diperlakukan sebagai file eksternal di sebelah .exe, bukan asset yang dibundel.
- Hanya folder `public/` (HTML/CSS/JS untuk GUI) yang dibundel sebagai asset, karena itu murni dibaca, tidak pernah ditulis.
- Kalau nanti pindah `.exe` ke komputer lain, cukup bawa file `.exe` + `config.json` (opsional, kalau mau bawa setting yang sudah ada) — folder `chrome-profiles` akan dibuat ulang otomatis, tapi tentu tanpa sesi login yang lama.
- Target build saat ini: `node18-win-x64` (Windows 64-bit). Kalau butuh target lain (mis. `node18-linux-x64` atau `node18-macos-x64`), tambahkan di array `"targets"` pada bagian `"pkg"` di `package.json`.
- Paket `pkg` dari Vercel ini sudah tidak aktif dikembangkan. Kalau suatu saat build gagal karena versi Node terbaru tidak didukung, coba fork komunitas `@yao-pkg/pkg` sebagai pengganti (perintah pemakaiannya sama).

## 7. Struktur Project

```
multi-chrome-launcher/
├── config.json           # konfigurasi (bisa diedit manual atau lewat GUI)
├── package.json
├── src/
│   ├── chromeFinder.js    # deteksi lokasi Chrome otomatis
│   ├── launcher.js        # logika inti: buka/tutup profile, load/save config
│   ├── index.js           # CLI: buka semua Chrome langsung
│   └── server.js          # server Express + API untuk GUI
└── public/
    ├── index.html          # halaman GUI
    ├── style.css
    └── app.js
```
