// The AI call for the AI functions (ask/ask.mjs, ask/grade.mjs): the JSON replies, the origin check, and the call that tries
// the providers in order within one time budget. Google's Gemini first (env.GEMINI_API_KEY, model env.GEMINI_MODEL or
// GEMINI_MODEL), then Groq's models (env.GROQ_API_KEY, the optional env.GROQ_MODEL tried first). Keys are host secrets,
// never in the site files. Both speak OpenAI's chat format. The file keeps its old name (build_site.py and both callers).
export const GEMINI_MODEL = 'gemini-4-hydrogen';
export const MODELS = ['openai/gpt-oss-120b', 'qwen/qwen3.8-27b', 'openai/gpt-oss-20b'];
const GEMINI_URL = 'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions';
const GROQ_URL = 'https://api.groq.com/openai/v1/chat/completions';
// clients give up at 20 s (Ask AI) and 25 s (Explain); waiting on Cloudflare is not CPU time. Gemini leaves GROQ_RESERVE to Groq.
const TIME_BUDGET = 15000, GROQ_RESERVE = 4000;
// Gemini 4 always thinks, and its thinking counts as output: room enough that it cannot cut the answer
const GEMINI_TOKENS = 4000;

export const json = (status, body) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
export const fail = (status, error, message) => json(status, { error, message });
// a call from another site. The browser sends Origin on these POSTs; a missing Origin is refused too,
// so a script cannot spend the AI quota by simply leaving the header out. This site and localhost are allowed.
export function foreign(req) {
  const origin = req.headers.get('origin');
  if (!origin) return true;
  let oh = ''; try { oh = new URL(origin).host; } catch (e) {}
  return oh !== new URL(req.url).host && !/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(oh);
}
function modelParams(model, tokens) {
  if (model.startsWith('gemini')) return { reasoning_effort: 'low', max_tokens: GEMINI_TOKENS };
  if (model.startsWith('openai/gpt-oss')) return { reasoning_effort: 'low', include_reasoning: false, max_completion_tokens: tokens.oss };
  if (model.startsWith('qwen/')) return { reasoning_effort: 'none', max_completion_tokens: tokens.other };
  return { max_completion_tokens: tokens.other };
}
// the providers that have a key, in order
const providers = env => [
  env.GEMINI_API_KEY && { url: GEMINI_URL, key: env.GEMINI_API_KEY, models: [env.GEMINI_MODEL || GEMINI_MODEL] },
  env.GROQ_API_KEY && { url: GROQ_URL, key: env.GROQ_API_KEY, models: [...new Set([env.GROQ_MODEL, ...MODELS].filter(Boolean))] }
].filter(Boolean);
// read(text) turns the model's reply into the result, or null to try the next model.
// Gives { out, model }, or { error: 'config' } (no key, or every key refused), 'busy' (a 429 on the way) or 'upstream'.
export async function chat(env, messages, { temperature = 0.3, tokens = { oss: 1100, other: 800 }, read = t => t } = {}) {
  const list = providers(env);
  const t0 = Date.now(); let busy = false, refused = 0;
  for (const [i, p] of list.entries()) {
    const reserve = i < list.length - 1 ? GROQ_RESERVE : 0;
    for (const model of p.models) {
      const left = TIME_BUDGET - reserve - (Date.now() - t0); if (left < 1500) break;
      const ac = new AbortController(), timer = setTimeout(() => ac.abort(), left);
      try {
        const r = await fetch(p.url, { method: 'POST', signal: ac.signal, headers: { authorization: `Bearer ${p.key}`, 'content-type': 'application/json' },
          body: JSON.stringify({ model, messages, temperature, ...modelParams(model, tokens) }) });
        if (r.status === 401 || r.status === 403) { refused++; break; }   // this provider's key: on to the next provider
        if (!r.ok) { if (r.status === 429) busy = true; continue; }
        const data = await r.json();
        const text = String(data?.choices?.[0]?.message?.content || '').replace(/<(think|thought)>[\s\S]*?<\/\1>/g, '').trim();
        const out = text ? read(text) : null;
        if (out) return { out, model };
      } catch (e) { /* timeout, network or an unreadable reply: try the next model */ } finally { clearTimeout(timer); }
    }
  }
  return { error: refused === list.length ? 'config' : busy ? 'busy' : 'upstream' };
}
