const path = require('path');
const express = require('express');
const {
  loadConfig,
  saveConfig,
  buildProfileList,
  launchOneProfile,
  launchAllProfiles,
} = require('./launcher');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.static(path.join(__dirname, '..', 'public')));

// Ambil seluruh config + daftar profile yang sudah "diratakan" (termasuk hasil dari "count")
app.get('/api/state', (req, res) => {
  try {
    const config = loadConfig();
    const profiles = buildProfileList(config);
    res.json({ config, profiles });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Update pengaturan global (chromePath, baseCacheDir, startUrl, tileWindows, dst)
app.put('/api/settings', (req, res) => {
  try {
    const config = loadConfig();
    const updatable = [
      'chromePath', 'baseCacheDir', 'startUrl', 'tileWindows', 'screenSize', 'windowSize', 'count',
    ];
    updatable.forEach((key) => {
      if (Object.prototype.hasOwnProperty.call(req.body, key)) {
        config[key] = req.body[key];
      }
    });
    saveConfig(config);
    res.json({ config });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Tambah profile masjid baru
app.post('/api/profiles', (req, res) => {
  try {
    const config = loadConfig();
    const { name, url } = req.body;
    if (!name || !name.trim()) {
      return res.status(400).json({ error: 'Nama profile wajib diisi.' });
    }
    const safeName = name.trim();
    if (!Array.isArray(config.profiles)) config.profiles = [];
    if (config.profiles.some((p) => p.name === safeName)) {
      return res.status(400).json({ error: 'Nama profile sudah ada, gunakan nama lain.' });
    }
    config.profiles.push({ name: safeName, url: url || undefined, enabled: true });
    saveConfig(config);
    res.json({ config });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Edit profile (nama lama di param, body berisi field baru)
app.put('/api/profiles/:name', (req, res) => {
  try {
    const config = loadConfig();
    const oldName = req.params.name;
    const profile = (config.profiles || []).find((p) => p.name === oldName);
    if (!profile) return res.status(404).json({ error: 'Profile tidak ditemukan.' });

    if (typeof req.body.name === 'string' && req.body.name.trim()) profile.name = req.body.name.trim();
    if (typeof req.body.url === 'string') profile.url = req.body.url.trim() || undefined;
    if (typeof req.body.enabled === 'boolean') profile.enabled = req.body.enabled;

    saveConfig(config);
    res.json({ config });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Hapus profile
app.delete('/api/profiles/:name', (req, res) => {
  try {
    const config = loadConfig();
    config.profiles = (config.profiles || []).filter((p) => p.name !== req.params.name);
    saveConfig(config);
    res.json({ config });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Buka satu Chrome untuk satu profile
app.post('/api/launch/:name', (req, res) => {
  try {
    const config = loadConfig();
    const profiles = buildProfileList(config);
    const profile = profiles.find((p) => p.name === req.params.name);
    if (!profile) return res.status(404).json({ error: 'Profile tidak ditemukan.' });
    const result = launchOneProfile(config, profile, null);
    res.json({ result });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Buka semua Chrome yang aktif
app.post('/api/launch-all', (req, res) => {
  try {
    const config = loadConfig();
    const results = launchAllProfiles(config);
    res.json({ results });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.listen(PORT, () => {
  console.log(`GUI berjalan di http://localhost:${PORT}`);
});
