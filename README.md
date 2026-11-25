# Scripted chase overlay (Vercel)

Files: `public/index.html` (overlay + control panel), `api/state.js` (saves the script), `package.json`.

## Deploy (free)
1. Put this folder in a GitHub repository (or run `npx vercel` inside it).
2. On vercel.com choose Add New > Project, import the repository, press Deploy.
3. In the project open Storage, add Upstash Redis (Marketplace, free plan) and connect it to the project. This adds the Redis environment variables automatically.
4. Redeploy (Deployments > the latest one > Redeploy).

## Use
- Control panel: `https://YOUR-PROJECT.vercel.app/`.
- OBS Browser source: `https://YOUR-PROJECT.vercel.app/#overlay`, width 1366, height 768.
- Set the script, press Start auto-play. The overlay runs it by itself.

Notes: there is no login, so anyone who has your site link can open the control panel and change the script. Keep the link private. The overlay checks the server every 3 seconds, so a long stream uses some Redis requests; check Upstash's current free limits.
