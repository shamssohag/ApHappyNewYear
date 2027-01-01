// Vercel Serverless Function: /api/count
// Zero dependencies — uses native fetch with Upstash Redis REST API
const BASE_COUNT = 155;
const REDIS_KEY = 'asiapost_2027_downloads';

module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Expires', '0');

  const url = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;

  if (!url || !token) {
    return res.status(503).json({
      error: 'Redis not configured',
      count: BASE_COUNT,
      synced: false
    });
  }

  try {
    const isIncrement = req.method === 'POST';
    const endpoint = isIncrement
      ? `${url}/incr/${encodeURIComponent(REDIS_KEY)}`
      : `${url}/get/${encodeURIComponent(REDIS_KEY)}`;

    const upstream = await fetch(endpoint, {
      method: isIncrement ? 'POST' : 'GET',
      headers: {
        Authorization: `Bearer ${token}`
      }
    });

    if (!upstream.ok) {
      return res.status(502).json({
        error: 'Upstream Redis error',
        count: BASE_COUNT,
        synced: false
      });
    }

    const data = await upstream.json();
    const raw = Number(data && data.result);
    const liveCount = Number.isFinite(raw) && raw > 0 ? raw : 0;

    return res.status(200).json({
      count: BASE_COUNT + liveCount,
      synced: true
    });
  } catch (err) {
    return res.status(500).json({
      error: 'Internal server error',
      count: BASE_COUNT,
      synced: false
    });
  }
};
