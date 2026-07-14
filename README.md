# Multi Chrome Uploader

Membuka banyak jendela Google Chrome sekaligus, masing-masing dengan folder
cache/profile (cookie & login) yang terpisah. Cocok untuk mengelola banyak
akun Google/YouTube untuk upload video pengajian dari beberapa masjid.

## 1. Persiapan

Butuh Node.js (versi 18 ke atas) dan Google Chrome sudah terinstall di
komputer.

```bash
cd multi-chrome-uploader
npm install
```

## 2. Atur config.json

Buka `config.json`. Setiap akun/masjid = satu objek di array `profiles`:

```json
{
  "chromePath": "",
  "startUrl": "https://studio.youtube.com",
  "launchDelayMs": 1500,
  "profiles": [
    {
      "name": "Masjid Al-Ikhlas",
      "userDataDir": "./profiles/masjid-al-ikhlas",
      "windowSize": { "width": 1280, "height": 800 },
      "windowPosition": { "x": 0, "y": 0 }
    }
  ]
}
```

Keterangan field:

- **chromePath** (opsional, global): path manual ke `chrome.exe` / aplikasi
  Chrome, kalau program tidak berhasil menemukannya otomatis. Contoh Windows:
  `"C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe"`.
- **startUrl** (global, bisa dioverride per profile): halaman yang otomatis
  dibuka, default ke YouTube Studio.
- **launchDelayMs**: jeda (ms) antar pembukaan Chrome, biar tidak berat
  dibuka sekaligus.
- **profiles**: daftar akun. Setiap profile:
  - **name**: nama bebas, hanya untuk label di log.
  - **userDataDir**: folder khusus untuk profile ini — di sinilah
    cache, cookie, dan status login tersimpan. **Wajib beda tiap akun.**
  - **windowSize / windowPosition**: opsional, biar jendela-jendela tidak
    tumpang tindih.
  - **chromePath / startUrl**: opsional, override nilai global khusus
    profile ini.
- Mau buka berapa Chrome? Tinggal tambah/kurangi jumlah objek di
  `profiles`. Tidak ada batas di kode — 10, 20, berapa pun bisa.

## 3. Jalankan

```bash
npm start
```

Setiap Chrome yang terbuka akan **kosong/logout** pertama kali (karena
folder profile-nya baru). Login manual ke akun Google masing-masing sekali
saja — setelah itu, sesi login akan tersimpan di folder `userDataDir`
masing-masing dan otomatis tetap login di run berikutnya.

## 4. Tips

- Jangan pakai folder `userDataDir` yang sama untuk dua akun berbeda —
  nanti sesi login akan tertimpa/tercampur.
- Folder `profiles/` sebaiknya jangan diunggah/dibagikan ke orang lain,
  karena berisi sesi login akun Google kamu.
- Kalau Chrome gagal ditemukan otomatis, isi `chromePath` di config.json.
