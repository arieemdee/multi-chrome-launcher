const os = require('os');
const path = require('path');
const fs = require('fs');

/**
 * Mencari lokasi chrome.exe / Google Chrome di sistem.
 * @param {string} customPath - path manual dari config.json (opsional)
 * @returns {string} path ke executable Chrome
 */
function findChrome(customPath) {
  if (customPath && customPath.trim() !== '') {
    if (fs.existsSync(customPath)) return customPath;
    console.warn(`chromePath di config.json tidak ditemukan: ${customPath}. Mencoba lokasi default...`);
  }

  const platform = os.platform();
  const candidates = [];

  if (platform === 'win32') {
    const localAppData = process.env.LOCALAPPDATA || '';
    const programFiles = process.env['PROGRAMFILES'] || 'C:\\Program Files';
    const programFilesX86 = process.env['PROGRAMFILES(X86)'] || 'C:\\Program Files (x86)';
    candidates.push(
      path.join(programFiles, 'Google', 'Chrome', 'Application', 'chrome.exe'),
      path.join(programFilesX86, 'Google', 'Chrome', 'Application', 'chrome.exe'),
      path.join(localAppData, 'Google', 'Chrome', 'Application', 'chrome.exe')
    );
  } else if (platform === 'darwin') {
    candidates.push(
      '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
      path.join(os.homedir(), 'Applications/Google Chrome.app/Contents/MacOS/Google Chrome')
    );
  } else {
    candidates.push(
      '/usr/bin/google-chrome-stable',
      '/usr/bin/google-chrome',
      '/usr/bin/chromium-browser',
      '/usr/bin/chromium',
      '/snap/bin/chromium'
    );
  }

  for (const candidate of candidates) {
    if (candidate && fs.existsSync(candidate)) return candidate;
  }

  throw new Error(
    'Tidak menemukan Chrome secara otomatis. Silakan isi "chromePath" di config.json dengan lokasi chrome.exe secara manual.'
  );
}

module.exports = { findChrome };
