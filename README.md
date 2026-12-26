# Scripted chase overlay (Vercel)

Files: `public/index.html` (control panel), `public/overlay.html` (OBS), `public/engine.js` (match rules), `api/state.js` (saves the script), `package.json`.

## Deploy (free)
1. Put this folder in a GitHub repository (or run `npx vercel` inside it).
2. On vercel.com choose Add New > Project, import the repository, press Deploy.
3. In the project open Storage, add Upstash Redis (Marketplace, free plan) and connect it to the project. This adds the Redis environment variables automatically.
4. Redeploy (Deployments > the latest one > Redeploy).

5. In Settings > Environment Variables add `ADMIN_PASSWORD`, then redeploy.

## Use
- Control panel: `https://YOUR-PROJECT.vercel.app/`
- OBS Browser source: `https://YOUR-PROJECT.vercel.app/overlay.html`, 1366 x 768
- **Match type**: format, teams, players, automatic screens, colours.
- **Match script**: target, starting position and ball by ball overs.
- Enter the password and press Save.
- **During live**: press Run once. Toss, playing XI, innings, breaks and scorecards are automatic. The other buttons are optional.

The overlay checks the server about every 1.5 seconds while open (the panel preview does too). Check your Upstash free limits.
