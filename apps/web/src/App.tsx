import { useEffect, useState } from "react";

type Trade = {
  tradeId: string;
  version: number;
  status: "ACTIVE" | "CANCELLED";
  pair: string;
  side: "BUY" | "SELL";
  quantity: string;
  price: string;
  tradedAt: string;
};

export default function App() {
  const [trades, setTrades] = useState<Trade[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadTrades() {
      try {
        const response = await fetch("/api/trades");
        if (!response.ok) throw new Error(`The API replied ${response.status}`);
        setTrades(await response.json());
        setError("");
      } catch {
        setError("Can't load trades. Is the API running?");
      }
    }

    loadTrades();
    const timer = setInterval(loadTrades, 2000);
    return () => clearInterval(timer);
  }, []);

  return (
    <main>
      <h1>Trades</h1>
      {error && <p role="alert">{error}</p>}
      <table>
        <thead>
          <tr>
            <th>Trade</th>
            <th>Pair</th>
          </tr>
        </thead>
        <tbody>
          {trades.map((trade) => (
            <tr key={trade.tradeId}>
              <td>{trade.tradeId}</td>
              <td>{trade.pair}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </main>
  );
}
