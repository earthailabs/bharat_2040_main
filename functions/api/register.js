// Cloudflare Pages Function for the waitlist form.
// Needs a KV namespace bound as REGISTRATIONS; without it, returns 503 and the page asks people to call.
const ALLOWED = new Set(['Diabetes', 'BP', 'Cholesterol', 'Weight', 'Not sure']);

export async function onRequestPost({ request, env }) {
  if (!env.REGISTRATIONS) return json(503, { ok: false });
  let body;
  try {
    const text = await request.text();
    if (text.length > 4000) return json(400, { ok: false });
    body = JSON.parse(text);
  } catch {
    return json(400, { ok: false });
  }
  const name = String(body.name || '').trim().slice(0, 100);
  const phone = String(body.phone || '').replace(/\D/g, '');
  const conditions = (Array.isArray(body.conditions) ? body.conditions : []).filter((c) => ALLOWED.has(c));
  if (!name || !/^[6-9]\d{9}$/.test(phone) || !conditions.length) return json(400, { ok: false });

  const receivedAt = new Date().toISOString();
  await env.REGISTRATIONS.put(`${receivedAt}_${phone}`, JSON.stringify({ name, phone, conditions, receivedAt }));
  return json(200, { ok: true });
}

function json(status, obj) {
  return new Response(JSON.stringify(obj), { status, headers: { 'Content-Type': 'application/json' } });
}
