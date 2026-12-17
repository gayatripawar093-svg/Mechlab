# MechLab on Vercel

1. Get an API key at https://console.anthropic.com (API billing is separate from a claude.ai subscription).
2. Deploy this folder to Vercel (drag the folder into vercel.com/new, push to GitHub and import it, or run `npx vercel` here).
3. In Vercel: Project, Settings, Environment Variables. Add `ANTHROPIC_API_KEY` with your key (Production). Optional: `ANTHROPIC_MODEL` to change the model.
4. Redeploy once so the variable takes effect.

The key stays on the server in `api/chat.js`; it is never sent to the browser.
Set a monthly spend limit in the Anthropic console, because anyone with your site link can use the chat and photo solver.
