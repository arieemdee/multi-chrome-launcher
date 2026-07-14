const { loadConfig, launchAllProfiles } = require('./launcher');

function main() {
  let config;
  try {
    config = loadConfig();
  } catch (err) {
    console.error(err.message);
    process.exit(1);
  }

  try {
    const launched = launchAllProfiles(config);
    console.log(`\nTotal ${launched.length} Chrome berhasil dibuka:`);
    launched.forEach((c) => console.log(`- ${c.name} (PID: ${c.pid})`));
    console.log('\nSelesai. Setiap Chrome punya folder cache/profile sendiri sehingga login akun Google-nya terpisah.');
  } catch (err) {
    console.error('Gagal membuka Chrome:', err.message);
    process.exit(1);
  }
}

main();
