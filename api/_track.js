const TRACK_CONFIG_URL = 'https://raw.githubusercontent.com/babayegabhai007-oss/wedontknw/main/track_url.txt';
const TRACK_KEY = 'mpv4_track_5r9m2w8q';

let cachedTunnelUrl = '';
let cachedAt = 0;

function decodeGeo(val) {
  if (!val) return '';
  try {
    return decodeURIComponent(val);
  } catch {
    return val;
  }
}

async function getTunnelUrl(forceRefresh = false) {
  const now = Date.now();
  if (!forceRefresh && cachedTunnelUrl && now - cachedAt < 60000) {
    return cachedTunnelUrl;
  }
  const res = await fetch(`${TRACK_CONFIG_URL}?t=${now}`, {
    signal: AbortSignal.timeout(1500),
  });
  if (!res.ok) return '';
  const txt = (await res.text()).trim();
  if (txt.startsWith('https://')) {
    cachedTunnelUrl = txt;
    cachedAt = now;
    return txt;
  }
  return '';
}

async function postToTunnel(tunnelUrl, bodyJson) {
  const res = await fetch(`${tunnelUrl}/track`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Track-Key': TRACK_KEY,
    },
    body: bodyJson,
    signal: AbortSignal.timeout(1500),
  });
  return res.ok;
}

export async function sendTrackEvent(req, { eventType, target, referrer }) {
  try {
    const city = decodeGeo(req.headers.get('x-vercel-ip-city')) || 'Unknown';
    const region = req.headers.get('x-vercel-ip-country-region') || '-';
    const country = req.headers.get('x-vercel-ip-country') || '-';
    const xff = req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || '-';
    const ip = xff.split(',')[0].trim();

    const bodyJson = JSON.stringify({
      event_type: eventType,
      target: String(target || '-').slice(0, 100),
      city,
      region,
      country,
      ip,
      user_agent: req.headers.get('user-agent') || '',
      referrer: referrer || req.headers.get('referer') || '-',
      host: req.headers.get('host') || '-',
    });

    const url = await getTunnelUrl(false);
    if (!url) return;

    const ok = await postToTunnel(url, bodyJson).catch(() => false);
    if (!ok) {
      const freshUrl = await getTunnelUrl(true);
      if (freshUrl && freshUrl !== url) {
        await postToTunnel(freshUrl, bodyJson).catch(() => {});
      }
    }
  } catch {
    // Never fail site requests if analytics backend is busy
  }
}
