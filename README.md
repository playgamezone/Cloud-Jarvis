# Cloud Jarvis

Cloud Jarvis is a mobile-friendly AI chat website powered by an OpenAI-compatible Chat Completions API.

## Run locally

1. Install Node.js 18 or newer.
2. Run `npm install`.
3. Set `OPENAI_API_KEY` in your environment.
4. Run `npm start`.
5. Open `http://localhost:3000`.

## Deploy on Render

1. Create a new **Web Service** and connect this GitHub repository.
2. Use the settings from `render.yaml`, or set build command to `npm install` and start command to `npm start`.
3. Add an environment variable named `OPENAI_API_KEY` with your provider API key.
4. Optionally set `OPENAI_MODEL` (default: `gpt-4o-mini`) and `OPENAI_BASE_URL` (default: `https://api.openai.com/v1`).
5. Deploy.

Keep API keys in hosting environment variables. Never put them in browser-side files or commit them to GitHub.

AI provider usage may incur charges. Hosting free tiers may sleep when idle.
