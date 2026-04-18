import { useEffect, useMemo, useState } from "react";
import "./App.css";

function App() {
  const [pairs, setPairs] = useState([]);
  const [selectedIndex, setSelectedIndex] = useState(0);

  useEffect(() => {
    const fetchPairs = () => {
      fetch("http://localhost:5000/api/trending")
        .then((res) => res.json())
        .then((data) => setPairs(data.items || []))
        .catch((err) => console.error(err));
    };

    fetchPairs();

    const interval = setInterval(fetchPairs, 60000);

    return () => clearInterval(interval);
  }, []);

  const selectedPair = useMemo(() => {
    return pairs[selectedIndex] || null;
  }, [pairs, selectedIndex]);

  return (
    <div className="page">
      <header className="topbar">
        <div>
          <p className="eyebrow">DEX Discovery Prototype</p>
          <h1>Why Trending</h1>
        </div>
        <div className="topbar-note">React + Node MVP</div>
      </header>

      <div className="layout">
        <aside className="sidebar card-shell">
          <div className="panel-header">
            <h2>Trending Pairs</h2>
            <span className="badge">{pairs.length} pairs</span>
          </div>

          <div className="table-head">
            <span>#</span>
            <span>Pair</span>
            <span>24h</span>
            <span>Liq.</span>
          </div>

          <div className="pair-list">
            {pairs.map((pair, index) => (
              <button
                key={pair.id || index}
                className={`pair-row ${selectedIndex === index ? "active" : ""}`}
                onClick={() => setSelectedIndex(index)}
              >
                <span className="rank">{pair.rank}</span>

                <span className="pair-meta">
                  <span className="pair-name">{pair.pairName}</span>
                  <span className="network">{pair.network}</span>
                </span>

                <span className={pair.change24h >= 0 ? "positive" : "negative"}>
                  {pair.change24h}%
                </span>

                <span className="liquidity-value">{pair.liquidity}</span>
              </button>
            ))}
          </div>
        </aside>

        <main className="main">
          {selectedPair ? (
            <>
              <section className="hero card-shell">
                <div className="hero-top">
                  <div>
                    <p className="eyebrow">Selected Pair</p>
                    <h2>{selectedPair.pairName}</h2>
                    <p className="network-line">{selectedPair.network}</p>
                  </div>

                  <div className="score-box">
                    <span className="score-label">Trend Score</span>
                    <span className="score-value">{selectedPair.trendScore}</span>
                  </div>
                </div>

                <div className="stats-grid">
                  <div className="stat-card">
                    <span className="stat-label">Price</span>
                    <span className="stat-value">{selectedPair.price}</span>
                  </div>

                  <div className="stat-card">
                    <span className="stat-label">24h Volume</span>
                    <span className="stat-value">{selectedPair.volume24h}</span>
                  </div>

                  <div className="stat-card">
                    <span className="stat-label">Liquidity</span>
                    <span className="stat-value">{selectedPair.liquidity}</span>
                  </div>

                  <div className="stat-card">
                    <span className="stat-label">Transactions</span>
                    <span className="stat-value">{selectedPair.transactions24h}</span>
                  </div>

                  <div className="stat-card">
                    <span className="stat-label">Buy / Sell</span>
                    <span className="stat-value">
                      {selectedPair.buyTxns} / {selectedPair.sellTxns}
                    </span>
                  </div>

                  <div className="stat-card">
                    <span className="stat-label">Age</span>
                    <span className="stat-value">{selectedPair.age}</span>
                  </div>
                </div>
              </section>

              <section className="bottom-grid">
                <div className="card-shell info-card">
                  <div className="panel-header">
                    <h3>Why Trending</h3>
                  </div>
                  <ul className="reason-list">
                    {selectedPair.whyTrending.map((reason, idx) => (
                      <li key={idx}>{reason}</li>
                    ))}
                  </ul>
                </div>

                <div className="card-shell info-card">
                  <div className="panel-header">
                    <h3>Risk Notes</h3>
                  </div>
                  <ul className="reason-list">
                    {selectedPair.riskNotes.map((note, idx) => (
                      <li key={idx}>{note}</li>
                    ))}
                  </ul>
                </div>

                <div className="card-shell info-card confidence-card">
                  <div className="panel-header">
                    <h3>Trend Strength</h3>
                  </div>
                  <div className="confidence-wrap">
                    <div className="confidence-bar">
                      <div
                        className="confidence-fill"
                        style={{ width: `${selectedPair.trendScore}%` }}
                      />
                    </div>
                    <p className="confidence-text">
                      {selectedPair.trendScore >= 75
                        ? "Strong move with clear market attention."
                        : selectedPair.trendScore >= 50
                        ? "Moderate activity with some support."
                        : "Weaker setup. Be careful."}
                    </p>
                  </div>
                </div>
              </section>
            </>
          ) : (
            <div className="card-shell empty-state">Loading pairs...</div>
          )}
        </main>
      </div>

      <footer className="attribution">
        Data provided by{" "}
        <a
          href="https://www.geckoterminal.com/dex-api"
          target="_blank"
          rel="noopener noreferrer"
        >
          GeckoTerminal API
        </a>
      </footer>
    </div>
  );
}

export default App;