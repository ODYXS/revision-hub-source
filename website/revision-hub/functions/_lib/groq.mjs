// Groq, for the AI functions (ask/ask.mjs, ask/grade.mjs): the JSON replies, the origin check, and the call that tries
// the models in order within one time budget. env holds GROQ_API_KEY (a host secret, never in the site files) and the
// optional GROQ_MODEL, tried first.
export const MODELS = ['openai/gpt-oss-120b', 'qwen/qwen3.8-27b', 'openai/gpt-oss-20b'];
const GROQ_URL = 'https://api.groq.com/openai/v1/chat/completions';
const TIME_BUDGET = 9000;

export const json = (status, body) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
export const fail = (status, error, message) => json(status, { error, message });
// a call from another site (the browser sends Origin); this site and localhost are allowed
export function foreign(req) {
  const origin = req.headers.get('origin');
  if (!origin) return false;
  let oh = ''; try { oh = new URL(origin).host; } catch (e) {}
  return oh !== new URL(req.url).host && !/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(oh);
}
function modelParams(model, tokens) {
  if (model.startsWith('openai/gpt-oss')) return { reasoning_effort: 'low', include_reasoning: false, max_completion_tokens: tokens.oss };
  if (model.startsWith('qwen/')) return { reasoning_effort: 'none', max_completion_tokens: tokens.other };
  return { max_completion_tokens: tokens.other };
}
// read(text) turns the model's reply into the result, or null to try the next model.
// Gives { out, model }, or { error: 'config' } (key refused), 'busy' (a 429 on the way) or 'upstream'.
export async function chat(env, messages, { temperature = 0.3, tokens = { oss: 1100, other: 800 }, read = t => t } = {}) {
  const models = [...new Set([env.GROQ_MODEL, ...MODELS].filter(Boolean))];
  const t0 = Date.now(); let busy = false;
  for (const model of models) {
    const left = TIME_BUDGET - (Date.now() - t0); if (left < 1500) break;
    const ac = new AbortController(), timer = setTimeout(() => ac.abort(), left);
    try {
      const r = await fetch(GROQ_URL, { method: 'POST', signal: ac.signal, headers: { authorization: `Bearer ${env.GROQ_API_KEY}`, 'content-type': 'application/json' },
        body: JSON.stringify({ model, messages, temperature, ...modelParams(model, tokens) }) });
      if (r.status === 401 || r.status === 403) return { error: 'config' };
      if (!r.ok) { if (r.status === 429) busy = true; continue; }
      const data = await r.json();
      const text = String(data?.choices?.[0]?.message?.content || '').replace(/<think>[\s\S]*?<\/think>/g, '').trim();
      const out = text ? read(text) : null;
      if (out) return { out, model };
    } catch (e) { /* timeout, network or an unreadable reply: try the next model */ } finally { clearTimeout(timer); }
  }
  return { error: busy ? 'busy' : 'upstream' };
}
