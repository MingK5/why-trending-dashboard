const express = require("express");
const cors = require("cors");
const axios = require("axios");

const app = express();
const PORT = 5000;

app.use(cors());
app.use(express.json());

const GT_BASE_URL = "https://api.geckoterminal.com/api/v2";

function formatCompactCurrency(value) {
  const num = Number(value);

  if (!Number.isFinite(num)) return "N/A";

  if (Math.abs(num) >= 1_000_000_000) return `$${(num / 1_000_000_000).toFixed(1)}B`;
  if (Math.abs(num) >= 1_000_000) return `$${(num / 1_000_000).toFixed(1)}M`;
  if (Math.abs(num) >= 1_000) return `$${(num / 1_000).toFixed(1)}K`;
  if (Math.abs(num) >= 1) return `$${num.toFixed(2)}`;
  return `$${num.toFixed(8)}`;
}

function formatPrice(value) {
  const num = Number(value);

  if (!Number.isFinite(num)) return "N/A";

  if (num >= 1000) {
    return `$${num.toLocaleString(undefined, { maximumFractionDigits: 2 })}`;
  }

  if (num >= 1) {
    return `$${num.toLocaleString(undefined, { maximumFractionDigits: 4 })}`;
  }

  return `$${num.toFixed(8)}`;
}

function formatAge(dateString) {
  if (!dateString) return "N/A";

  const created = new Date(dateString);
  if (Number.isNaN(created.getTime())) return "N/A";

  const now = new Date();
  const diffMs = now - created;

  if (diffMs < 0) return "N/A";

  const hours = Math.floor(diffMs / (1000 * 60 * 60));
  const days = Math.floor(hours / 24);
  const years = Math.floor(days / 365);

  if (hours < 24) return `${hours}h`;
  if (days < 365) return `${days}d`;
  return `${years}y`;
}

function buildTrendAnalysis(pool) {
  const reasons = [];
  const risks = [];

  const change24h = Number(pool.change24hRaw || 0);
  const volume24h = Number(pool.volume24hRaw || 0);
  const liquidity = Number(pool.liquidityRaw || 0);
  const buys = Number(pool.buyTxnsRaw || 0);
  const sells = Number(pool.sellTxnsRaw || 0);
  const txns = Number(pool.transactions24hRaw || 0);

  let score = 40;

  // Momentum / attention logic
  if (change24h > 80) {
    reasons.push("Very strong 24h upside.");
    score += 20;
  } else if (change24h > 30) {
    reasons.push("Strong 24h price move.");
    score += 15;
  } else if (change24h > 10) {
    reasons.push("Solid 24h gain.");
    score += 10;
  } else if (change24h > 0) {
    reasons.push("Still up on the day.");
    score += 5;
  } else if (change24h < -50) {
    reasons.push("Heavy 24h selloff is drawing attention.");
    risks.push("Strong downward momentum.");
    score += 15;
  } else if (change24h < -20) {
    reasons.push("Sharp drop is putting this pair on watch.");
    risks.push("Price is still under pressure.");
    score += 10;
  } else if (change24h < 0) {
    reasons.push("Weak 24h price action is still drawing interest.");
    score += 4;
  }

  // Volume vs liquidity
  if (liquidity > 0 && volume24h / liquidity > 2) {
    reasons.push("Volume is high for this liquidity.");
    score += 15;
  } else if (liquidity > 0 && volume24h / liquidity > 0.5) {
    reasons.push("Trading activity looks healthy.");
    score += 8;
  }

  // Buy / sell flow
  if (buys > sells * 1.1) {
    reasons.push("Buys are leading sells.");
    score += 10;
  } else if (sells > buys * 1.1) {
    reasons.push("Sell activity is elevated.");
    risks.push("Sells are leading buys.");
    score += 6;
  }

  // Overall transaction activity
  if (txns > 10000) {
    reasons.push("Very active trading.");
    score += 10;
  } else if (txns > 3000) {
    reasons.push("Good transaction flow.");
    score += 5;
  }

  // New pool effect
  if (pool.age.endsWith("h") || pool.age.endsWith("d")) {
    reasons.push("New pool getting attention.");
    risks.push("New pools can move fast.");
    score += 5;
  }

  // Risk penalties
  if (change24h > 100) {
    risks.push("Big pump could fade fast.");
    score -= 5;
  }

  if (change24h < -60) {
    risks.push("Selloff may not be over.");
    score -= 5;
  }

  if (liquidity > 0 && liquidity < 300000) {
    risks.push("Low liquidity can cause sharp moves.");
    score -= 8;
  }

  if (reasons.length === 0) {
    reasons.push("Active pair, but signals are mixed.");
  }

  if (risks.length === 0) {
    risks.push("No major warning sign, but still a risky DEX pair.");
  }

  score = Math.max(0, Math.min(100, Math.round(score)));

  return {
    trendScore: score,
    whyTrending: reasons,
    riskNotes: risks,
  };
}

function normalizeNetworkName(rawNetwork) {
  if (!rawNetwork) return "Unknown";

  return rawNetwork
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function mapPoolToFrontend(pool, index) {
  const attr = pool.attributes || {};

  const buys24h = Number(attr.transactions?.h24?.buys || 0);
  const sells24h = Number(attr.transactions?.h24?.sells || 0);
  const totalTxns24h = buys24h + sells24h;

  const change24h = Number(attr.price_change_percentage?.h24 || 0);
  const liquidityUsd = Number(attr.reserve_in_usd || 0);
  const volumeUsd24h = Number(attr.volume_usd?.h24 || 0);

  const network =
    attr.network?.data?.id ||
    pool.relationships?.network?.data?.id ||
    pool.id?.split("_")[0] ||
    "unknown";

  const baseSymbol =
    pool.relationships?.base_token?.data?.id ||
    attr.base_token_symbol ||
    "BASE";

  const quoteSymbol =
    pool.relationships?.quote_token?.data?.id ||
    attr.quote_token_symbol ||
    "QUOTE";

  const pairName =
    attr.name ||
    `${attr.base_token_symbol || "BASE"} / ${attr.quote_token_symbol || "QUOTE"}`;

  const raw = {
    id: pool.id,
    rank: index + 1,
    pairName,
    network: normalizeNetworkName(network),
    price: formatPrice(attr.base_token_price_usd),
    change24h: Number(change24h.toFixed(2)),
    liquidity: formatCompactCurrency(liquidityUsd),
    volume24h: formatCompactCurrency(volumeUsd24h),
    transactions24h: totalTxns24h.toLocaleString(),
    buyTxns: buys24h.toLocaleString(),
    sellTxns: sells24h.toLocaleString(),
    age: formatAge(attr.pool_created_at),

    change24hRaw: change24h,
    liquidityRaw: liquidityUsd,
    volume24hRaw: volumeUsd24h,
    transactions24hRaw: totalTxns24h,
    buyTxnsRaw: buys24h,
    sellTxnsRaw: sells24h,
  };

  const analysis = buildTrendAnalysis(raw);

  return {
    id: raw.id,
    rank: raw.rank,
    pairName: raw.pairName,
    network: raw.network,
    price: raw.price,
    change24h: raw.change24h,
    liquidity: raw.liquidity,
    volume24h: raw.volume24h,
    transactions24h: raw.transactions24h,
    buyTxns: raw.buyTxns,
    sellTxns: raw.sellTxns,
    age: raw.age,
    trendScore: analysis.trendScore,
    whyTrending: analysis.whyTrending,
    riskNotes: analysis.riskNotes,
  };
}

app.get("/", (req, res) => {
  res.json({ message: "Why Trending API is running" });
});

app.get("/api/trending", async (req, res) => {
  try {
    const response = await axios.get(`${GT_BASE_URL}/networks/trending_pools`, {
      headers: {
        Accept: "application/json",
      },
      params: {
        include: "base_token,quote_token,dex,network",
        page: 1,
      },
    });

    const pools = response.data?.data || [];
    const top4 = pools.slice(0, 4).map(mapPoolToFrontend);

    res.json({ items: top4 });
  } catch (error) {
    console.error(
      "Failed to fetch GeckoTerminal trending pools:",
      error.response?.data || error.message
    );

    res.status(500).json({
      error: "Failed to fetch live trending pools from GeckoTerminal",
      details: error.response?.data || error.message,
    });
  }
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});