# NSE OrderBlock Bloomberg Terminal

A free, open-source, institutional-grade **NSE Order Block, Option Chain & Global Macro Terminal** inspired by `order-block.com` and Bloomberg Terminal.

## Project Structure
- `index.html` — Main terminal shell (GitHub Pages ready)
- `css/styles.css` — Bloomberg Obsidian theme & responsive layout
- `js/data.js` — NSE F&O universe, Option Chain (Call/Put OI), Institutional Money Flow (FII/DII/MF/Retail), Global Commodities, and Oil/LNG Tanker routes
- `js/orderblock.js` — Market Breadth Histogram, Sectors Heatmap, Institutional Flow Funnel, Bullish/Bearish Contenders & Setup Cards
- `js/company_flow.js` — Company Deep-Dive: Live Call/Put OI Ladder, PCR, Max Pain & "Who is Putting Money Where" Flow Breakdown
- `js/tanker_map.js` — D3 + TopoJSON Vector World Map tracking Oil & LNG Tankers across global chokepoints
- `js/commodities.js` — Crypto (BTC, ETH, XRP), Gold, Silver, WTI/Brent Crude, Natural Gas & LNG live board
- `js/portfolio.js` — My Portfolio MTM P&L, SMC Alignment & Position Size Calculator
- `js/journal.js` — Trading Journal with Equity Curve & Daily P&L Heatmap
- `backend/server.js` — Node.js + Express live NSE/Yahoo/CoinGecko proxy server
- `backend/cloudflare-worker.js` — Free serverless proxy for GitHub Pages

## Quick Start
1. **GitHub Pages (Frontend)**: Push all root files (`index.html`, `css/`, `js/`) to a GitHub repo and enable **Settings → Pages → main / (root)**.
2. **Backend (Optional Local/Cloud Server)**:
   ```bash
   cd backend
   npm install
   npm start
   ```
   
