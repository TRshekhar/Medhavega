// Reports this computer's network address so QR codes work for phones on the same Wi-Fi.
// CommonJS. app.js mounts GET /api/public/lan with it; server.js prints the address when the server starts.
//
const os = require('os');

function lanAddress() {
  const found = [];
  Object.values(os.networkInterfaces()).forEach((list) => {
    (list || []).forEach((item) => {
      if (item.family === 'IPv4' && !item.internal) found.push(item.address);
    });
  });
  // Prefer the usual home / office ranges over virtual adapters (Docker, WSL, VPN).
  return found.find((a) => a.startsWith('192.168.')) || found.find((a) => a.startsWith('10.')) || found[0] || null;
}

function mountLan(app, port) {
  app.get('/api/public/lan', (req, res) => {
    const ip = lanAddress();
    if (!ip) return res.status(404).json({ success: false, error: { code: 'NO_NETWORK', message: 'No network address found.' } });
    return res.json({ success: true, data: { ip, url: `http://${ip}:${port}` } });
  });
}

module.exports = { lanAddress, mountLan };
