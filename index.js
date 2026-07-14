const fs = require('fs');
const path = require('path');
const puppeteer = require('puppeteer-core');
const { findChrome } = require('./find-chrome');

// Saat di-package pakai `pkg`, __dirname menunjuk ke virtual filesystem
// (snapshot) di dalam exe yang read-only — tidak bisa dipakai untuk
// mkdir/menulis file. Jadi kalau berjalan sebagai exe hasil pkg, semua path
// (config.json, folder profiles) harus relatif ke folder tempat exe itu
// berada, bukan ke __dirname.
const baseDir = process.pkg ? path.dirname(process.execPath) : __dirname;

function loadConfig() {
  const configPath = path.join(baseDir, 'config.json');
  if (!fs.existsSync(configPath)) {
    throw new Error(
      `config.json tidak ditemukan di ${configPath}. Pastikan config.json ada di folder yang sama dengan file exe.`
    );
  }
  return JSON.parse(fs.readFileSync(configPath, 'utf-8'));
}

async function launchProfile(profile, globalConfig) {
  const userDataDir = path.resolve(baseDir, profile.userDataDir);
  fs.mkdirSync(userDataDir, { recursive: true });

  const chromePath =
    profile.chromePath || globalConfig.chromePath || findChrome();
  if (!chromePath) {
    throw new Error(
      'Google Chrome tidak ditemukan otomatis. Isi field "chromePath" di config.json dengan path ke chrome.exe / Chrome kamu.'
    );
  }

  const width = profile.windowSize?.width || 1280;
  const height = profile.windowSize?.height || 800;

  const args = [
    `--window-size=${width},${height}`,
    // Google mendeteksi Chrome yang dikendalikan CDP (Puppeteer) dan
    // menampilkan "This browser or app may not be secure". Flag di bawah
    // menghilangkan salah satu penanda automation-nya.
    '--disable-blink-features=AutomationControlled',
  ];
  if (profile.windowPosition) {
    args.push(`--window-position=${profile.windowPosition.x},${profile.windowPosition.y}`);
  }
  if (profile.proxy) {
    args.push(`--proxy-server=${profile.proxy}`);
  }

  const browser = await puppeteer.launch({
    headless: false,
    executablePath: chromePath,
    userDataDir,
    args,
    defaultViewport: null,
    // Puppeteer otomatis menambahkan --enable-automation, yang juga jadi
    // salah satu pemicu deteksi Google. Ini kita matikan.
    ignoreDefaultArgs: ['--enable-automation'],
  });

  const pages = await browser.pages();
  const page = pages[0] || (await browser.newPage());

  // navigator.webdriver = true adalah penanda automation paling umum yang
  // dicek Google. Kita sembunyikan sebelum halaman apapun dimuat.
  await page.evaluateOnNewDocument(() => {
    Object.defineProperty(navigator, 'webdriver', { get: () => undefined });
  });

  // User-agent default Puppeteer/CDP kadang berbeda dari Chrome biasa;
  // pakai user-agent Chrome yang wajar.
  await page.setUserAgent(
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36'
  );

  const startUrl = profile.startUrl || globalConfig.startUrl || 'https://studio.youtube.com';
  await page.goto(startUrl, { waitUntil: 'domcontentloaded' });

  console.log(`[OK] "${profile.name}" -> profile dir: ${userDataDir}`);
  return browser;
}

async function main() {
  const config = loadConfig();
  const profiles = config.profiles || [];

  if (profiles.length === 0) {
    console.error('Tidak ada profile di config.json. Tambahkan minimal 1 profile di array "profiles".');
    process.exit(1);
  }

  console.log(`Akan membuka ${profiles.length} Chrome...\n`);

  for (const profile of profiles) {
    try {
      await launchProfile(profile, config);
    } catch (err) {
      console.error(`[GAGAL] "${profile.name}": ${err.message}`);
    }
    // jeda antar buka Chrome biar tidak berat sekaligus / tidak dianggap bot
    await new Promise((r) => setTimeout(r, config.launchDelayMs ?? 1500));
  }

  console.log('\nSemua Chrome selesai dibuka. Tutup jendela Chrome secara manual saat sudah selesai upload.');
}

main().catch((err) => {
  console.error('Terjadi error:', err);
  process.exit(1);
});
