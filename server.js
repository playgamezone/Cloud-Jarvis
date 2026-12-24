const express = require("express");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;
const API_URL = (process.env.OPENAI_BASE_URL || "https://api.openai.com/v1").replace(/\/$/, "");
const MODEL = process.env.OPENAI_MODEL || "gpt-4o-mini";

app.use(express.json({ limit: "1mb" }));
app.use(express.static(path.join(__dirname, "public")));

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, service: "Cloud Jarvis" });
});

app.post("/api/chat", async (req, res) => {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return res.status(503).json({
      error: "Cloud Jarvis is not connected to an AI provider yet. Add OPENAI_API_KEY in your hosting environment settings."
    });
  }

  const messages = Array.isArray(req.body.messages) ? req.body.messages : [];
  const safeMessages = messages
    .filter((m) => m && ["user", "assistant"].includes(m.role) && typeof m.content === "string")
    .slice(-20)
    .map((m) => ({ role: m.role, content: m.content.slice(0, 12000) }));

  if (!safeMessages.length || safeMessages[safeMessages.length - 1].role !== "user") {
    return res.status(400).json({ error: "Please enter a message first." });
  }

  try {
    const response = await fetch(`${API_URL}/chat/completions`, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${apiKey}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: MODEL,
        messages: [
          { role: "system", content: "You are Cloud Jarvis, a helpful, clear, friendly AI assistant. Give practical answers and explain steps simply." },
          ...safeMessages
        ],
        temperature: 0.7
      })
    });

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      return res.status(response.status).json({
        error: data.error?.message || "The AI provider returned an error. Check your API settings."
      });
    }

    const answer = data.choices?.[0]?.message?.content;
    if (!answer) return res.status(502).json({ error: "The AI provider returned an empty response." });
    res.json({ answer });
  } catch (error) {
    res.status(502).json({ error: "Could not reach the AI provider. Please try again." });
  }
});

app.get("*", (_req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

app.listen(PORT, () => {
  console.log(`Cloud Jarvis listening on port ${PORT}`);
});
