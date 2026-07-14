const { spawn } = require('child_process');
const os = require('os');

const args = process.argv.slice(2);
const isCliMode = args.includes('--cli') || args.includes('--all');

function openBrowser(url) {
  const platform = os.platform();
  try {
    if (platform === 'win32') {
      spawn('cmd', ['/c', 'start', '', url], { detached: true, stdio: 'ignore' }).unref();
    } else if (platform === 'darwin') {
      spawn('open', [url], { detached: true, stdio: 'ignore' }).unref();
    } else {
      spawn('xdg-open', [url], { detached: true, stdio: 'ignore' }).unref();
    }
  } catch (err) {
    console.log(`Tidak bisa membuka browser otomatis. Buka manual ke: ${url}`);
  }
}

if (isCliMode) {
  // Mode CLI: langsung buka semua Chrome yang aktif, tanpa GUI.
  require('./index');
} else {
  // Mode default: jalankan server GUI, lalu buka browser ke situ.
  require('./server');
  setTimeout(() => openBrowser('http://localhost:3000'), 700);
}
