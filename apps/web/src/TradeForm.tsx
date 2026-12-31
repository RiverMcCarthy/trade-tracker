import { useState, type SubmitEvent } from "react";

type FieldErrors = Record<string, string[] | undefined>;

export function TradeForm() {
  // Kept the same until a trade is accepted, so trying again can't count it twice.
  const [eventId, setEventId] = useState(() => crypto.randomUUID());
  const [errors, setErrors] = useState<FieldErrors>({});
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = Object.fromEntries(new FormData(form));

    setSending(true);
    setErrors({});
    setMessage("");

    try {
      const response = await fetch("/api/trades", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          ...values,
          eventId,
          version: 1,
          type: "NEW",
          tradedAt: new Date().toISOString(),
        }),
      });

      if (response.status === 202) {
        form.reset();
        setEventId(crypto.randomUUID());
        setMessage("Trade sent");
      } else if (response.status === 400) {
        setErrors((await response.json()).errors);
      } else {
        setMessage("Trade not sent. Please try again.");
      }
    } catch {
      setMessage("Trade not sent. Please try again.");
    } finally {
      setSending(false);
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <label>
        Trade ID
        <input name="tradeId" />
      </label>
      {errors.tradeId && <p role="alert">{errors.tradeId[0]}</p>}

      <label>
        Pair
        <input name="pair" />
      </label>
      {errors.pair && <p role="alert">{errors.pair[0]}</p>}

      <label>
        Side
        <select name="side">
          <option value="BUY">Buy</option>
          <option value="SELL">Sell</option>
        </select>
      </label>

      <label>
        Quantity
        <input name="quantity" inputMode="decimal" />
      </label>
      {errors.quantity && <p role="alert">{errors.quantity[0]}</p>}

      <label>
        Price
        <input name="price" inputMode="decimal" />
      </label>
      {errors.price && <p role="alert">{errors.price[0]}</p>}

      <button disabled={sending}>{sending ? "Sending..." : "Add trade"}</button>
      <p role="status">{message}</p>
    </form>
  );
}
