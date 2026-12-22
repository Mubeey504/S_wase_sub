import 'dotenv/config';
import express from 'express';
import axios from 'axios';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { randomUUID } from 'node:crypto';

const app = express();
const port = Number(process.env.PORT || 3000);
const baseUrl = process.env.PAYBETA_BASE_URL || 'https://api.sandbox.paybeta.ng/v2';
const apiKey = process.env.PAYBETA_API_KEY;

app.use(helmet());
app.use(cors({ origin: process.env.ALLOWED_ORIGIN || false }));
app.use(express.json({ limit: '20kb' }));
app.use('/api/', rateLimit({ windowMs: 60_000, limit: 30, standardHeaders: true, legacyHeaders: false }));

function requireConfig(_req, res, next) {
  if (!apiKey || apiKey === 'PASTE_YOUR_SANDBOX_KEY_HERE') {
    return res.status(503).json({ status: 'error', message: 'Sandbox API key is not configured on the server.' });
  }
  next();
}

async function paybeta(path, options = {}) {
  const response = await axios.request({
    url: `${baseUrl}${path}`,
    method: options.method || 'GET',
    data: options.body ? JSON.parse(options.body) : undefined,
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
      'P-API-KEY': apiKey,
      ...(options.headers || {})
    },
    timeout: 20000,
    validateStatus: () => true
  });
  if (response.status < 200 || response.status >= 300) {
    const error = new Error(response.data?.message || `Paybeta returned HTTP ${response.status}`);
    error.status = response.status;
    throw error;
  }
  return response.data;
}

app.get('/health', (_req, res) => res.json({ app: 'S. Wase Sub API', status: 'ok', mode: 'sandbox' }));

app.get('/api/data/providers', requireConfig, async (_req, res) => {
  try {
    res.json(await paybeta('/data-bundle/providers'));
  } catch (error) {
    res.status(502).json({ status: 'error', message: error.message });
  }
});

const networks = new Set(['mtn', 'airtel', 'glo', '9mobile']);
app.get('/api/data/plans/:network', requireConfig, async (req, res) => {
  const network = String(req.params.network).toLowerCase();
  if (!networks.has(network)) return res.status(400).json({ status: 'error', message: 'Unsupported network.' });
  try {
    res.json(await paybeta('/data-bundle/list', {
      method: 'GET',
      body: JSON.stringify({ service: `${network}_data` })
    }));
  } catch (error) {
    res.status(502).json({ status: 'error', message: error.message });
  }
});

app.post('/api/purchase/airtime', requireConfig, async (req, res) => {
  const { network, phoneNumber, amount } = req.body || {};
  const n = String(network || '').toLowerCase();
  const phone = String(phoneNumber || '');
  const value = Number(amount);
  if (!networks.has(n) || !/^0\d{10}$/.test(phone) || !Number.isInteger(value) || value < 50 || value > 50000) {
    return res.status(400).json({ status: 'error', message: 'Check network, 11-digit phone number and amount (₦50–₦50,000).' });
  }
  try {
    const result = await paybeta('/airtime/purchase', {
      method: 'POST',
      body: JSON.stringify({ service: `${n}_vtu`, phoneNumber: phone, amount: value, reference: `SWS-${randomUUID()}` })
    });
    res.status(200).json(result);
  } catch (error) {
    res.status(502).json({ status: 'error', message: error.message });
  }
});

app.post('/api/purchase/data', requireConfig, async (req, res) => {
  const { network, phoneNumber, amount, code } = req.body || {};
  const n = String(network || '').toLowerCase();
  const phone = String(phoneNumber || '');
  const value = Number(amount);
  const bundleCode = String(code || '').trim();
  if (!networks.has(n) || !/^0\d{10}$/.test(phone) || !Number.isInteger(value) || value < 1 || value > 50000 || !bundleCode || bundleCode.length > 40) {
    return res.status(400).json({ status: 'error', message: 'Check network, phone number, amount and data bundle code.' });
  }
  try {
    const result = await paybeta('/data-bundle/purchase', {
      method: 'POST',
      body: JSON.stringify({ service: `${n}_data`, amount: value, phoneNumber: phone, code: bundleCode, reference: `SWS-${randomUUID()}` })
    });
    res.status(200).json(result);
  } catch (error) {
    res.status(502).json({ status: 'error', message: error.message });
  }
});

app.use((err, _req, res, _next) => {
  console.error('Unhandled server error:', err.message);
  res.status(500).json({ status: 'error', message: 'Unexpected server error.' });
});

app.listen(port, () => console.log(`S. Wase Sub sandbox API listening on port ${port}`));
