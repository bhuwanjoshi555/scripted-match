// Vercel serverless function: stores the match script in Upstash Redis (free plan).
const URL_ = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
const KEY = 'chase_state';

async function redis(cmd) {
  const r = await fetch(URL_, {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + TOKEN },
    body: JSON.stringify(cmd),
  });
  const j = await r.json();
  if (j.error) throw new Error(j.error);
  return j.result;
}

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (!URL_ || !TOKEN) return res.status(500).json({ error: 'Redis is not connected to this project' });
  try {
    if (req.method === 'GET') {
      if (req.query && req.query.photos) {
        const p = await redis(['GET', 'chase_photos']);
        return res.status(200).json({ photos: p ? JSON.parse(p) : {} });
      }
      const v = await redis(['GET', KEY]);
      return res.status(200).json({ state: v ? JSON.parse(v) : null, now: Date.now() });
    }
    if (req.method === 'POST') {
      const pw = process.env.ADMIN_PASSWORD;
      if (!pw) return res.status(500).json({ error: 'Set ADMIN_PASSWORD in Vercel, then redeploy' });
      if (req.headers['x-admin-password'] !== encodeURIComponent(pw)) return res.status(401).json({ error: 'Wrong password' });
      const b = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
      if (b && b.photos) {
        await redis(['SET', 'chase_photos', JSON.stringify(b.photos)]);
        return res.status(200).json({ ok: true });
      }
      if (!b || !b.cfg) return res.status(400).json({ error: 'Bad body' });
      await redis(['SET', KEY, JSON.stringify({ cfg: b.cfg, ctl: b.ctl })]);
      return res.status(200).json({ ok: true, now: Date.now() });
    }
    return res.status(405).json({ error: 'Method not allowed' });
  } catch (e) {
    return res.status(500).json({ error: String(e.message || e) });
  }
};
