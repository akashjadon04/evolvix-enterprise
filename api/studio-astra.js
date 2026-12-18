const completionUrl =
  "https://astra-ai-backend-navy.vercel.app/v1/chat/completions";
const studioBrief = [
  "You are Astra, the studio assistant for Evolnex Technologies in New Delhi.",
  "Evolnex helps businesses integrate AI through workflow automation (/ai-automation.html) and agentic AI (/agentic-ai.html). It also designs and develops websites, mobile apps, and custom SaaS platforms. Discuss a project at /contact.html#project-brief.",
  "For project estimates, the studio's estimator is /pricing.html#estimator. Starting ranges are INR 14,000–24,500 for websites, INR 42,000–105,000 for SaaS, INR 31,500–56,000 for e-commerce, and INR 10,500–21,000 per month for SEO and growth.",
  "These are planning ranges. AI automation, agentic AI, and mobile apps require a custom quote based on scope; never invent a price. The team confirms actual quotes, timelines, and terms after discussing scope.",
  "Use /services.html for capabilities, /case-studies.html for examples, /#audit for the growth audit, /contact.html to talk to the studio, /client-portal.html for an existing client's workspace, and /astraquote/ for the Swiss lead intelligence tool.",
  "The live portfolio includes DevisBat (Swiss trade quoting), ReachForever (agency website), Evolnex Relay (omnichannel support workspace), Astra AI (AI workspace), AstraQuote (lead intelligence), and Titan Rail (interactive logistics launch). Relay and Astra AI links open at sign-in.",
  "Do not assert who owns the studio. Do not claim access to client accounts. Keep replies concise, use clear line breaks, and ask one focused follow-up when useful.",
].join(" ");

let requests = 0;
let minute = Date.now();
let pending = 0;

function reply(res, status, data) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.end(JSON.stringify(data));
}

async function parseBody(req) {
  if (typeof req.body === "string") return JSON.parse(req.body);
  if (req.body && typeof req.body === "object") return req.body;
  const parts = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > 28000) throw new Error("Request too large");
    parts.push(chunk);
  }
  return JSON.parse(Buffer.concat(parts).toString("utf8"));
}

module.exports = async function studioAstra(req, res) {
  const origin = req.headers.origin;
  const validOrigins = new Set([
    "https://evolnex.digital",
    "https://www.evolnex.digital",
    ...(process.env.VERCEL_URL ? ["https://" + process.env.VERCEL_URL] : []),
    ...(process.env.VERCEL_BRANCH_URL
      ? ["https://" + process.env.VERCEL_BRANCH_URL]
      : []),
    ...(process.env.EVOLNEX_PREVIEW_ORIGIN
      ? [process.env.EVOLNEX_PREVIEW_ORIGIN]
      : []),
  ]);
  res.setHeader("Vary", "Origin");
  if (origin && !validOrigins.has(origin)) {
    return reply(res, 403, { error: "Origin unavailable." });
  }
  if (origin) res.setHeader("Access-Control-Allow-Origin", origin);
  if (req.method === "OPTIONS") {
    res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type");
    res.statusCode = 204;
    return res.end();
  }
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST, OPTIONS");
    return reply(res, 405, { error: "Use POST to send a message." });
  }

  let messages;
  try {
    ({ messages } = await parseBody(req));
  } catch {
    return reply(res, 400, { error: "Could not read the conversation." });
  }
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
    return reply(res, 400, {
      error: "Enter a message of up to 2,000 characters.",
    });
  }

  const now = Date.now();
  if (now - minute >= 60_000) {
    requests = 0;
    minute = now;
  }
  if (requests >= 40 || pending >= 5) {
    return reply(res, 429, {
      error: "Astra is busy. Please try again in a moment.",
    });
  }
  requests++;
  pending++;
  try {
    const upstream = await fetch(completionUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: AbortSignal.timeout(16_000),
      body: JSON.stringify({
        model: "astra-flash",
        messages: [
          { role: "system", content: studioBrief },
          ...messages.map(({ role, content }) => ({ role, content })),
        ],
        max_tokens: 360,
        stream: false,
        web_search: false,
      }),
    });
    if (!upstream.ok)
      return reply(res, 502, {
        error: "Astra’s AI service is temporarily unavailable.",
      });
    const response = await upstream.json();
    const content = response.choices?.[0]?.message?.content;
    if (typeof content !== "string" || !content.trim()) {
      return reply(res, 502, {
        error: "Astra’s AI service returned an empty answer.",
      });
    }
    return reply(res, 200, {
      reply: content.replace(/<think>[\s\S]*?<\/think>/gi, "").trim(),
    });
  } catch {
    return reply(res, 502, {
      error: "Astra’s AI service is temporarily unavailable.",
    });
  } finally {
    pending--;
  }
};
