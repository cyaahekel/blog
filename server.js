const express = require('express');
const fetch = require('node-fetch');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());

// delay dipendekin biar nggak kena timeout vercel
const delay = (ms) => new Promise(resolve => setTimeout(resolve, ms));

// helper headers biar nggak ngulang
const getHeaders = () => ({
  'accept': '*/*',
  'authorization': process.env.WA_TOKEN,
  'content-type': 'application/json',
  'user-agent': 'Mozilla/5.0'
});

// ==========================================
// ROOT TEST (WAJIB BIAR GA ERROR DI ROOT)
// ==========================================
app.get('/', (req, res) => {
  res.send('API HIDUP 🚀');
});

// ==========================================
// 1. PAIR
// ==========================================
app.get('/api/pair', async (req, res) => {
  try {
    const nomor = req.query.no;
    if (!nomor) return res.status(400).json({ error: "Nomor kosong" });

    const deviceName = req.query.name || 'WACUAN-' + nomor;
    const mode = req.query.mode || 'off';

    const headers = getHeaders();

    const create = await fetch('https://pusatwa.com/api/user/devices', {
      method: 'POST',
      headers,
      body: JSON.stringify({ name: deviceName })
    });

    const createData = await create.json();
    const deviceId = createData?.id || createData?.data?.id;

    if (!deviceId) {
      return res.status(400).json({ error: "Gagal create device", data: createData });
    }

    await delay(500);

    await fetch(`https://pusatwa.com/api/user/devices/${deviceId}/scan-qr`, {
      method: 'POST',
      headers
    }).catch(() => {});

    await delay(500);

    await fetch(`https://pusatwa.com/api/user/devices/${deviceId}/mode`, {
      method: 'PUT',
      headers,
      body: JSON.stringify({ mode })
    }).catch(() => {});

    await delay(500);

    const pair = await fetch(`https://pusatwa.com/api/user/devices/${deviceId}/pair`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ phone: nomor })
    });

    const pairData = await pair.json();
    res.json(pairData);

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ==========================================
// 2. QR
// ==========================================
app.get('/api/qr', async (req, res) => {
  try {
    const headers = getHeaders();
    const name = req.query.name || 'WACUAN-QR';

    const create = await fetch('https://pusatwa.com/api/user/devices', {
      method: 'POST',
      headers,
      body: JSON.stringify({ name })
    });

    const data = await create.json();
    const id = data?.id || data?.data?.id;

    if (!id) return res.json(data);

    await delay(500);

    await fetch(`https://pusatwa.com/api/user/devices/${id}/scan-qr`, {
      method: 'POST',
      headers
    });

    await delay(1000);

    const qr = await fetch(`https://pusatwa.com/api/user/devices/${id}/qr`, {
      method: 'GET',
      headers
    });

    const qrData = await qr.json();
    res.json(qrData);

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ==========================================
// 3. DEVICES (FIX TOKEN ERROR)
// ==========================================
app.get('/api/devices', async (req, res) => {
  try {
    const response = await fetch('https://pusatwa.com/api/user/devices', {
      method: 'GET',
      headers: getHeaders()
    });

    const data = await response.json();
    res.json(data);

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ==========================================
// 4. MODE
// ==========================================
app.get('/api/mode', async (req, res) => {
  try {
    const { id, mode } = req.query;
    if (!id || !mode) return res.status(400).json({ error: "id/mode kosong" });

    const response = await fetch(`https://pusatwa.com/api/user/devices/${id}/mode`, {
      method: 'PUT',
      headers: getHeaders(),
      body: JSON.stringify({ mode })
    });

    const data = await response.json();
    res.json(data);

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ==========================================
// 5. STATUS
// ==========================================
app.get('/api/check-status', async (req, res) => {
  try {
    const name = req.query.id;
    if (!name) return res.status(400).json({ error: "ID kosong" });

    const response = await fetch('https://pusatwa.com/api/user/devices', {
      headers: getHeaders()
    });

    const data = await response.json();
    const devices = data.data || data;

    if (!Array.isArray(devices)) return res.json({ status: 'pending' });

    const found = devices.find(d => d.name === name);

    if (found?.status === 'connected') {
      return res.json({ status: 'connected', real_id: found.id });
    }

    res.json({ status: 'pending' });

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ==========================================
// VERCEL HANDLER (INI WAJIB)
// ==========================================
module.exports = (req, res) => app(req, res);
