const express = require('express');
const cors = require('cors');
const app = express();
const PORT = process.env.PORT || 4000;

app.use(cors());
app.use(express.json());

// Live NSE / Yahoo Finance Quote & Intraday Candles
app.get('/api/quote/:symbol', async (req, res) => {
  try {
    const sym = req.params.symbol.toUpperCase().endsWith('.NS') ? req.params.symbol.toUpperCase() : `${req.params.symbol.toUpperCase()}.NS`;
    const interval = req.query.interval || '15m';
    const range = req.query.range || '5d';
    const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(sym)}?interval=${interval}&range=${range}`;
    const r = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0' } });
    const data = await r.json();
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Live Crypto Prices (CoinGecko Free API)
app.get('/api/crypto', async (req, res) => {
  try {
    const url = 'https://api.coingecko.com/api/v3/simple/price?ids=bitcoin,ethereum,ripple,solana,binancecoin&vs_currencies=usd,inr&include_24hr_change=true';
    const r = await fetch(url);
    res.json(await r.json());
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// NSE Option Chain Proxy (Requires session cookie warm-up)
app.get('/api/option-chain/:symbol', async (req, res) => {
  try {
    const sym = req.params.symbol.toUpperCase();
    const home = await fetch('https://www.nseindia.com', { headers: { 'User-Agent': 'Mozilla/5.0' } });
    const cookies = home.headers.get('set-cookie') || '';
    const ocRes = await fetch(`https://www.nseindia.com/api/option-chain-equities?symbol=${encodeURIComponent(sym)}`, {
      headers: { 'User-Agent': 'Mozilla/5.0', 'Cookie': cookies, 'Accept': 'application/json' }
    });
    res.json(await ocRes.json());
  } catch (err) {
    res.status(500).json({ error: 'NSE Option Chain fetch failed', detail: err.message });
  }
});

app.listen(PORT, () => console.log(`NSE OrderBlock Backend running on http://localhost:${PORT}`));
