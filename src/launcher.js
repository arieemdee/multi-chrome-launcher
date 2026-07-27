const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');
const { findChrome } = require('./chromeFinder');

// Saat dibungkus jadi .exe dengan pkg, __dirname menunjuk ke snapshot READ-ONLY
// di dalam file exe. Supaya config.json bisa dibaca & ditulis sebagai file
// biasa di sebelah .exe, kita deteksi mode pkg dan pakai folder tempat .exe
// berada sebagai basis, bukan __dirname.
const isPkg = typeof process.pkg !== 'undefined';
const BASE_DIR = isPkg ? path.dirname(process.execPath) : path.join(__dirname, '..');
const CONFIG_PATH = path.join(BASE_DIR, 'config.json');

const DEFAULT_CONFIG = {
  chromePath: '',
  baseCacheDir: './chrome-profiles',
  startUrl: 'https://studio.youtube.com/',
  tileWindows: true,
  screenSize: { width: 1920, height: 1080 },
  windowSize: { width: 1280, height: 800 },
  profiles: [],
  count: 0,
};

function loadConfig() {
  if (!fs.existsSync(CONFIG_PATH)) {
    if (isPkg) {
      // Saat dijalankan sebagai .exe dan belum ada config.json di sebelahnya,
      // buatkan default otomatis supaya aplikasi tetap bisa langsung dipakai.
      fs.writeFileSync(CONFIG_PATH, JSON.stringify(DEFAULT_CONFIG, null, 2), 'utf-8');
      console.log(`config.json belum ada, dibuat otomatis di: ${CONFIG_PATH}`);
    } else {
      throw new Error('config.json tidak ditemukan di folder utama project.');
    }
  }
  return JSON.parse(fs.readFileSync(CONFIG_PATH, 'utf-8'));
}

function saveConfig(config) {
  fs.writeFileSync(CONFIG_PATH, JSON.stringify(config, null, 2), 'utf-8');
  return config;
}

function ensureDir(dir) {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
}

function buildProfileList(config) {
  let profiles = Array.isArray(config.profiles) ? config.profiles : [];
  if (profiles.length === 0 && config.count) {
    profiles = Array.from({ length: config.count }, (_, i) => ({
      name: `profile-${i + 1}`,
      enabled: true,
    }));
  }
  return profiles;
}

function computeLayout(n, screenSize) {
  const cols = Math.ceil(Math.sqrt(n));
  const rows = Math.ceil(n / cols);
  const w = Math.floor(screenSize.width / cols);
  const h = Math.floor(screenSize.height / rows);
  const positions = [];
  for (let i = 0; i < n; i++) {
    const col = i % cols;
    const row = Math.floor(i / cols);
    positions.push({ x: col * w, y: row * h, w, h });
  }
  return positions;
}

/**
 * Membuka satu profile Chrome.
 * @param {object} config - konfigurasi global
 * @param {object} profile - { name, url? }
 * @param {object|null} windowRect - { x, y, w, h } opsional untuk posisi/ukuran jendela
 */
function launchOneProfile(config, profile, windowRect) {
  const chromePath = findChrome(config.chromePath);
  const rawCacheDir = config.baseCacheDir || './chrome-profiles';
  const baseCacheDir = path.isAbsolute(rawCacheDir) ? rawCacheDir : path.resolve(BASE_DIR, rawCacheDir);
  ensureDir(baseCacheDir);

  const userDataDir = path.join(baseCacheDir, profile.name);
  ensureDir(userDataDir);

  const url = profile.url || config.startUrl || 'https://studio.youtube.com/';

  const args = [
    `--user-data-dir=${userDataDir}`,
    '--profile-directory=Default',
    '--no-first-run',
    '--no-default-browser-check',
    '--new-window',
    // Google mendeteksi Chrome yang dikendalikan CDP (Puppeteer) dan
    // menampilkan "This browser or app may not be secure". Flag di bawah
    // menghilangkan salah satu penanda automation-nya.
    '--disable-blink-features=AutomationControlled',
  ];

  if (windowRect) {
    args.push(`--window-size=${windowRect.w},${windowRect.h}`);
    args.push(`--window-position=${windowRect.x},${windowRect.y}`);
  } else if (config.windowSize) {
    args.push(`--window-size=${config.windowSize.width},${config.windowSize.height}`);
  }

  args.push(url);

  const child = spawn(chromePath, args, { detached: true, stdio: 'ignore' });
  child.unref();

  return { name: profile.name, pid: child.pid, userDataDir };
}

/**
 * Membuka semua profile yang enabled.
 */
function launchAllProfiles(config) {
  const profiles = buildProfileList(config).filter((p) => p.enabled !== false);
  if (profiles.length === 0) {
    throw new Error('Tidak ada profile aktif untuk dibuka. Cek "profiles" atau "count" di config.json.');
  }

  const screenSize = config.screenSize || { width: 1920, height: 1080 };
  const layout = config.tileWindows ? computeLayout(profiles.length, screenSize) : null;

  return profiles.map((profile, idx) =>
    launchOneProfile(config, profile, layout ? layout[idx] : null)
  );
}

module.exports = {
  CONFIG_PATH,
  loadConfig,
  saveConfig,
  buildProfileList,
  launchOneProfile,
  launchAllProfiles,
};
