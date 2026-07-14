const fs = require('fs');

// Lokasi umum instalasi Google Chrome per OS.
// Kalau Chrome kamu ada di lokasi lain, isi field "chromePath" di config.json.
const CANDIDATES = {
  win32: [
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    process.env.LOCALAPPDATA
      ? `${process.env.LOCALAPPDATA}\\Google\\Chrome\\Application\\chrome.exe`
      : null,
  ].filter(Boolean),
  darwin: [
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  ],
  linux: [
    '/usr/bin/google-chrome',
    '/usr/bin/google-chrome-stable',
    '/usr/bin/chromium-browser',
    '/usr/bin/chromium',
    '/snap/bin/chromium',
  ],
};

function findChrome() {
  const list = CANDIDATES[process.platform] || [];
  for (const p of list) {
    if (p && fs.existsSync(p)) return p;
  }
  return null;
}

module.exports = { findChrome };
