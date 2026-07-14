const statusBar = document.getElementById('statusBar');
const profileGrid = document.getElementById('profileGrid');
const countBadge = document.getElementById('countBadge');

function showStatus(message, isError = false) {
  statusBar.textContent = message;
  statusBar.hidden = false;
  statusBar.classList.toggle('error', isError);
  clearTimeout(showStatus._t);
  showStatus._t = setTimeout(() => { statusBar.hidden = true; }, 5000);
}

async function api(path, options = {}) {
  const res = await fetch(path, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Terjadi kesalahan');
  return data;
}

function renderProfiles(profiles) {
  profileGrid.innerHTML = '';
  countBadge.textContent = `${profiles.length} profile`;

  if (profiles.length === 0) {
    profileGrid.innerHTML = '<p class="empty-state">Belum ada masjid. Tambahkan lewat form di atas.</p>';
    return;
  }

  profiles.forEach((profile) => {
    const card = document.createElement('div');
    card.className = 'profile-card' + (profile.enabled === false ? ' disabled' : '');

    card.innerHTML = `
      <div class="arch-top" aria-hidden="true"></div>
      <div class="profile-name">${profile.name}</div>
      <div class="profile-url">${profile.url || '(pakai URL default)'}</div>
      <label class="toggle-row">
        <input type="checkbox" data-role="enabled" ${profile.enabled !== false ? 'checked' : ''}>
        Aktif
      </label>
      <div class="profile-actions">
        <button class="btn btn-primary btn-small" data-action="launch">Buka Chrome</button>
        <button class="btn btn-outline btn-small" data-action="rename">Ganti Nama</button>
        <button class="btn btn-danger btn-small" data-action="delete">Hapus</button>
      </div>
    `;

    card.querySelector('[data-action="launch"]').addEventListener('click', () => launchOne(profile.name));
    card.querySelector('[data-action="delete"]').addEventListener('click', () => deleteProfile(profile.name));
    card.querySelector('[data-action="rename"]').addEventListener('click', () => renameProfile(profile.name));
    card.querySelector('[data-role="enabled"]').addEventListener('change', (e) => {
      toggleEnabled(profile.name, e.target.checked);
    });

    profileGrid.appendChild(card);
  });
}

function fillSettings(config) {
  document.getElementById('chromePath').value = config.chromePath || '';
  document.getElementById('baseCacheDir').value = config.baseCacheDir || './chrome-profiles';
  document.getElementById('startUrl').value = config.startUrl || '';
  document.getElementById('tileWindows').checked = !!config.tileWindows;
  document.getElementById('screenWidth').value = (config.screenSize && config.screenSize.width) || 1920;
  document.getElementById('screenHeight').value = (config.screenSize && config.screenSize.height) || 1080;
}

async function refresh() {
  try {
    const { config, profiles } = await api('/api/state');
    renderProfiles(profiles);
    fillSettings(config);
  } catch (err) {
    showStatus(err.message, true);
  }
}

async function launchOne(name) {
  try {
    showStatus(`Membuka Chrome untuk ${name}...`);
    await api(`/api/launch/${encodeURIComponent(name)}`, { method: 'POST' });
    showStatus(`Chrome untuk ${name} berhasil dibuka.`);
  } catch (err) {
    showStatus(err.message, true);
  }
}

async function deleteProfile(name) {
  if (!confirm(`Hapus profile "${name}"? (folder cache tidak akan ikut terhapus)`)) return;
  try {
    await api(`/api/profiles/${encodeURIComponent(name)}`, { method: 'DELETE' });
    showStatus(`Profile ${name} dihapus.`);
    refresh();
  } catch (err) {
    showStatus(err.message, true);
  }
}

async function renameProfile(oldName) {
  const newName = prompt('Nama baru untuk profile ini:', oldName);
  if (!newName || newName.trim() === oldName) return;
  try {
    await api(`/api/profiles/${encodeURIComponent(oldName)}`, {
      method: 'PUT',
      body: JSON.stringify({ name: newName.trim() }),
    });
    showStatus(`Profile diganti nama menjadi ${newName.trim()}.`);
    refresh();
  } catch (err) {
    showStatus(err.message, true);
  }
}

async function toggleEnabled(name, enabled) {
  try {
    await api(`/api/profiles/${encodeURIComponent(name)}`, {
      method: 'PUT',
      body: JSON.stringify({ enabled }),
    });
    refresh();
  } catch (err) {
    showStatus(err.message, true);
  }
}

document.getElementById('addForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const name = document.getElementById('newName').value.trim();
  const url = document.getElementById('newUrl').value.trim();
  try {
    await api('/api/profiles', { method: 'POST', body: JSON.stringify({ name, url }) });
    document.getElementById('newName').value = '';
    document.getElementById('newUrl').value = '';
    showStatus(`Masjid "${name}" ditambahkan.`);
    refresh();
  } catch (err) {
    showStatus(err.message, true);
  }
});

document.getElementById('launchAllBtn').addEventListener('click', async () => {
  try {
    showStatus('Membuka semua Chrome...');
    const { results } = await api('/api/launch-all', { method: 'POST' });
    showStatus(`${results.length} Chrome berhasil dibuka.`);
  } catch (err) {
    showStatus(err.message, true);
  }
});

const settingsToggle = document.getElementById('settingsToggle');
const settingsBody = document.getElementById('settingsBody');
settingsToggle.addEventListener('click', () => {
  const isHidden = settingsBody.hidden;
  settingsBody.hidden = !isHidden;
  settingsToggle.querySelector('.chevron').classList.toggle('open', isHidden);
});

document.getElementById('saveSettingsBtn').addEventListener('click', async () => {
  const payload = {
    chromePath: document.getElementById('chromePath').value.trim(),
    baseCacheDir: document.getElementById('baseCacheDir').value.trim() || './chrome-profiles',
    startUrl: document.getElementById('startUrl').value.trim(),
    tileWindows: document.getElementById('tileWindows').checked,
    screenSize: {
      width: Number(document.getElementById('screenWidth').value) || 1920,
      height: Number(document.getElementById('screenHeight').value) || 1080,
    },
  };
  try {
    await api('/api/settings', { method: 'PUT', body: JSON.stringify(payload) });
    showStatus('Pengaturan disimpan.');
  } catch (err) {
    showStatus(err.message, true);
  }
});

refresh();
