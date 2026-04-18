# Why Trending – DEX Discovery Prototype

![Dashboard Preview](./screenshot.jpg)

## Overview
Why Trending is a React + Node.js prototype that analyzes live trending decentralized exchange (DEX) pools using the GeckoTerminal API.
Instead of only displaying raw pool data, the system converts market signals into readable explanations such as:
- Why a pair is trending
- Key risk notes
- Trend strength score
This shows how raw on-chain trading data can be transformed into actionable user insights.

---

## Objective
Most DEX dashboards show numbers only:
- Price change
- Volume
- Liquidity
- Transactions
New users may not understand **why** a token is trending.
This prototype bridges that gap by converting market metrics into simple insights.

---

## Tech Stack

### Frontend
- React
- CSS
- Auto refresh every 60 seconds

### Backend
- Node.js
- Express.js
- Axios

### Data Source
- GeckoTerminal Public API

---

## System Flow

```
GeckoTerminal API
        ↓
Node.js Backend
        ↓
Transform raw pool data
        ↓
Apply scoring logic
        ↓
Generate reasons + risks
        ↓
React Dashboard
```

---

## Live Data Used
The backend retrieves trending pools across all chains and extracts:
- Rank
- Pair name
- Network
- Price
- 24h %
- Liquidity
- 24h volume
- Buy / Sell transactions
- Pool age

---

## Custom Logic Layer
The unique feature of this prototype is the interpretation engine.

### Trend Score Inputs
| Metric                           | Impact                       |
| -------------------------------- | ---------------------------- |
| Strong positive price move       | Higher score                 |
| Heavy selloff but high attention | Moderate score               |
| High volume vs liquidity         | Higher score                 |
| Buys greater than sells          | Higher score                 |
| New pool                         | Higher score but higher risk |
| Low liquidity                    | Lower score                  |

## Example Outputs

### Why Trending
- Strong 24h upside
- Volume is high for liquidity
- Buys are leading sells
- Very active trading

### Risk Notes
- Big pump could fade fast
- Low liquidity can cause sharp moves
- New pools can move fast

---

## Frontend Features
1. Left panel trending pair list
2. Main selected pair dashboard
3. Trend Strength meter
4. Auto-refresh every 60 seconds
5. Clean dark-theme UI

---

## Why This Matters
This prototype shows how market data can be converted into:
- Better discovery experience
- Easier onboarding for new users
- Faster token screening
- Explainable rankings instead of raw lists

---

## Future Enhancements
- Historical trend tracking
- Rug risk indicators
- Whale wallet movement
- Holder concentration
- Developer wallet flags
- AI summary of trending tokens
- Sentiment from X / Twitter

---

## How to Run
1. Clone the repository
git clone https://github.com/MingK5/why-trending-dashboard.git
cd why-trending

2. Install frontend dependencies
cd client
npm install

3. Install backend dependencies
cd ../server
npm install

4. Start backend server
node server.js
Backend runs on: http://localhost:5000

5. Start frontend
Open a new terminal:
cd client
npm run dev
Frontend runs on: http://localhost:5173

6. Open in browser: http://localhost:5173