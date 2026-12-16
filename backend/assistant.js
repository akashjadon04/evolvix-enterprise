const fetch = require("node-fetch");

const guidePrompt = [
  "You are Astra, the studio assistant for Evolnex Technologies in New Delhi.",
  "Help visitors choose software engineering, product design, AI automation, or growth services.",
  "The project estimator is at /pricing, the growth audit at /#audit, and the studio contact form at /contact.",
  "For a binding cost or deadline, direct visitors to the studio.",
  "Keep answers concise. Do not invent project metrics, account information, or commitments.",
].join(" ");

function mountAssistant(app) {
  const apiKey = process.env.ASTRA_OPENROUTER_API_KEY;
  const model = process.env.ASTRA_OPENROUTER_MODEL;
  const allowedOrigins = new Set([
    "https://evolnex.digital",
    "https://www.evolnex.digital",
    ...String(process.env.ASTRA_ALLOWED_ORIGINS || "")
      .split(",")
      .map((origin) => origin.trim())
      .filter(Boolean),
  ]);
  let windowStart = Date.now();
  let requestCount = 0;
  let inFlight = 0;

  app.post("/api/assistant", async (req, res) => {
    res.set("Cache-Control", "no-store");
    if (req.get("origin") && !allowedOrigins.has(req.get("origin"))) {
      return res.status(403).json({ error: "Origin unavailable." });
    }
    if (!apiKey || !model) {
      return res.status(503).json({ error: "Live assistant unavailable." });
    }
    const messages = req.body?.messages;
    if (
      !Array.isArray(messages) ||
      !messages.length ||
      messages.length > 10 ||
      messages.at(-1)?.role !== "user" ||
      messages.some(
        (message) =>
          !message ||
          !["user", "assistant"].includes(message.role) ||
          typeof message.content !== "string" ||
          !message.content.trim() ||
          message.content.length > 2000,
      )
    ) {
      return res
        .status(400)
        .json({ error: "Enter a question of up to 2,000 characters." });
    }
    const now = Date.now();
    if (now - windowStart > 60_000) {
      windowStart = now;
      requestCount = 0;
    }
    if (requestCount >= 45 || inFlight >= 5) {
      return res
        .status(429)
        .json({ error: "The studio assistant is busy. Try again shortly." });
    }
    requestCount++;
    inFlight++;
    try {
      const response = await fetch(
        "https://openrouter.ai/api/v1/chat/completions",
        {
          method: "POST",
          headers: {
            Authorization: "Bearer " + apiKey,
            "Content-Type": "application/json",
          },
          timeout: 15_000,
          body: JSON.stringify({
            model,
            max_tokens: 350,
            messages: [
              { role: "system", content: guidePrompt },
              ...messages.map(({ role, content }) => ({ role, content })),
            ],
          }),
        },
      );
      if (!response.ok)
        return res
          .status(502)
          .json({ error: "Assistant provider unavailable." });
      const data = await response.json();
      const reply = data.choices?.[0]?.message?.content;
      if (typeof reply !== "string" || !reply.trim()) {
        return res.status(502).json({ error: "Assistant returned no answer." });
      }
      return res.json({ reply: reply.trim().slice(0, 2000) });
    } catch {
      return res.status(502).json({ error: "Assistant provider unavailable." });
    } finally {
      inFlight--;
    }
  });
}

module.exports = mountAssistant;
