const express = require("express");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json({ limit: "1mb" }));
app.use(express.static(path.join(__dirname, "public")));

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, service: "Cloud Jarvis" });
});

function cleanMessages(messages) {
  return (Array.isArray(messages) ? messages : [])
    .filter((m) => m && ["user", "assistant"].includes(m.role) && typeof m.content === "string")
    .slice(-20)
    .map((m) => ({ role: m.role, content: m.content.slice(0, 12000) }));
}

async function askGemini(messages, apiKey) {
  const model = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
  const contents = messages.map((m) => ({
    role: m.role === "assistant" ? "model" : "user",
    parts: [{ text: m.content }]
  }));

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
    {
      method: "POST",
      headers: {
        "x-goog-api-key": apiKey,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        systemInstruction: {
          parts: [{ text: "You are Cloud Jarvis, a helpful, clear, friendly AI assistant. Give practical answers and explain steps simply." }]
        },
        contents,
        generationConfig: { temperature: 0.7 }
      })
    }
  );

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message = data.error?.message || "Gemini returned an error. Check the Gemini API key and model settings.";
    const error = new Error(message);
    error.status = response.status;
    throw error;
  }

  const answer = data.candidates?.[0]?.content?.parts
    ?.map((part) => part.text || "")
    .join("")
    .trim();

  if (!answer) throw new Error("Gemini returned an empty response. Try another message.");
  return answer;
}

async function askOpenAI(messages, apiKey) {
  const apiUrl = (process.env.OPENAI_BASE_URL || "https://api.openai.com/v1").replace(/\/$/, "");
  const model = process.env.OPENAI_MODEL || "gpt-4o-mini";

  const response = await fetch(`${apiUrl}/chat/completions`, {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${apiKey}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      model,
      messages: [
        { role: "system", content: "You are Cloud Jarvis, a helpful, clear, friendly AI assistant. Give practical answers and explain steps simply." },
        ...messages
      ],
      temperature: 0.7
    })
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(data.error?.message || "OpenAI returned an error. Check your API settings.");
    error.status = response.status;
    throw error;
  }

  const answer = data.choices?.[0]?.message?.content;
  if (!answer) throw new Error("The AI provider returned an empty response.");
  return answer;
}

app.post("/api/chat", async (req, res) => {
  const messages = cleanMessages(req.body.messages);

  if (!messages.length || messages[messages.length - 1].role !== "user") {
    return res.status(400).json({ error: "Please enter a message first." });
  }

  try {
    let answer;

    // Prefer Gemini when GEMINI_API_KEY is configured; otherwise use OpenAI.
    if (process.env.GEMINI_API_KEY) {
      answer = await askGemini(messages, process.env.GEMINI_API_KEY);
    } else if (process.env.OPENAI_API_KEY) {
      answer = await askOpenAI(messages, process.env.OPENAI_API_KEY);
    } else {
      return res.status(503).json({
        error: "Cloud Jarvis needs an AI key. Add GEMINI_API_KEY in Render Environment Variables."
      });
    }

    res.json({ answer });
  } catch (error) {
    console.error("AI request failed:", error.message);
    res.status(error.status || 502).json({ error: error.message || "Could not reach the AI provider. Please try again." });
  }
});

app.get("*", (_req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

app.listen(PORT, () => {
  console.log(`Cloud Jarvis listening on port ${PORT}`);
});
