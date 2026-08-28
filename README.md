# The Triage Desk — Email to Action Items

This project is a runnable version of the supplied JSX component.

## What was fixed
- Replaced the non-standard `window.storage` calls with browser `localStorage`.
- Removed the direct Anthropic API call from the browser.
- Added a local Express server that keeps the AI API key out of the front-end.
- Added an OpenAI Responses API task-extraction endpoint.
- Added a no-key fallback extractor so the app still runs before AI is configured.
- Added Vite, React, Tailwind CSS, and Lucide setup.

## Windows setup

1. Install Node.js LTS from nodejs.org.
2. Unzip this project.
3. Open the unzipped folder in File Explorer.
4. Click the address bar, type `powershell`, and press Enter.
5. Run:

```powershell
npm install
```

6. Optional but recommended for AI extraction:

```powershell
Copy-Item .env.example .env
notepad .env
```

Put your OpenAI API key after `OPENAI_API_KEY=` and save the file.

7. Start the app:

```powershell
npm run dev
```

8. Open:

http://localhost:5173

## Without an API key
The app still opens and saves your email/task data locally. "Extract tasks" uses a basic local rule-based fallback instead of AI.

## Data storage
Email/task data is stored in your browser's local storage on this computer. Clearing browser site data will remove it, so use Export for backups.

## Important security note
Never put an API key inside `src/App.jsx`. The server reads it from `.env` so it is not exposed in browser code.
