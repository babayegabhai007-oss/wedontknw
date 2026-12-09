import { sendTrackEvent } from './_track.js';

export const config = {
  runtime: 'edge',
};

export default async function handler(req) {
  let body = {};
  try {
    if (req.method === 'POST') {
      body = await req.json();
    } else {
      const u = new URL(req.url);
      body = {
        event_type: u.searchParams.get('event_type') || 'visit',
        target: u.searchParams.get('target') || 'Page Load',
        referrer: u.searchParams.get('referrer') || '-',
      };
    }
  } catch {
    body = {};
  }

  const allowed = new Set(['visit', 'click', 'download']);
  const eventType = allowed.has(body.event_type) ? body.event_type : 'visit';
  await sendTrackEvent(req, {
    eventType,
    target: body.target || (eventType === 'visit' ? 'Page Load' : 'Page Click'),
    referrer: body.referrer,
  });

  return new Response(JSON.stringify({ ok: true }), {
    status: 200,
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': 'no-store',
    },
  });
}
