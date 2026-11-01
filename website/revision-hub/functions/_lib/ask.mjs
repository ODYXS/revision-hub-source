// Ask AI: POST /api/ask  →  answers a revision question with Groq. The host's own function calls ask(request, env)
// (host/cloudflare/api/ask.mjs, host/netlify/ask.mjs). env holds GROQ_API_KEY, a secret set on the host and never in the
// site files, and the optional GROQ_MODEL, tried first.
import { KB, ACCOUNTS, FR_ACCOUNTS } from './kb.mjs';

const MODELS = ['openai/gpt-oss-120b', 'qwen/qwen3.8-27b', 'openai/gpt-oss-20b'];
const GROQ_URL = 'https://api.groq.com/openai/v1/chat/completions';
const MAX_Q = 500, MAX_HIST = 4, MAX_HIST_LEN = 900, CONTEXT_CHARS = 3400, TOP_K = 5, TIME_BUDGET = 9000;

const COURSES = {
  fa: {
    name: 'Financial Accounting (IT-4U Ledger Lab)',
    scope: 'Introductory financial accounting at the level of the IT-4U case: the accounting equation, debit and credit, journal entries, VAT at 20% (Input VAT, Output VAT, VAT Payable, VAT Receivable), revenue and expenses, receivables and payables, bank loans and interest (principal × rate × months ÷ 12), fixed assets and straight-line depreciation by month, the income statement, the balance sheet and corporate income tax at 25%.',
    extra: () => `Use only these account names: ${ACCOUNTS.join(', ')}. The course has not covered prepaid expenses, accrued expenses, salaries payable, interest payable or unearned revenue yet: do not use them. Show journal entries as a markdown table with the columns Account | Debit | Credit and amounts with two decimals.`
  },
  ccs: {
    name: 'Composition & Communication Skills (CCS Revision Desk)',
    scope: 'Academic writing as a way of thinking (sessions S1 to S5: writing reveals, develops, directs, organizes and tests thought), thesis statements, claims and evidence, paragraph structure, essay planning, connectors, and the grammar sheets (capitalization, relative clauses, dates in US and UK English, punctuation).',
    extra: () => 'When you correct or improve a sentence, show the improved version and explain the rule in one line.'
  },
  macro: {
    name: 'Macroeconomics (Business Economics, EDHEC BBA)',
    scope: 'Chapters 2 to 4 of Business Economics: economic agents, aggregates, GDP by the production, income and expenditure approaches, the circular flow, the accounting identity Y = C + I + G + (X − M), leakages and injections; disposable income, the Keynesian consumption and saving functions (MPC, APC, MPS, APS, break-even income), Fisher\'s intertemporal choice, investment and its determinants, the Keynesian multiplier k = 1/(1 − c); the growth rate, GDP and GNP, nominal and real GDP, GDP per capita, PPP, the limits of GDP, the HDI, and the drivers of growth (Schumpeter, Kondratiev).',
    extra: () => 'Show every calculation step by step with its formula (for example ΔY = k × ΔI), and use the notation of the course: C₀, c, s, Yd, APC, APS, Y_R.'
  },
  sgc: {
    name: 'Societal and Global Challenges (SGC Loop Lab)',
    scope: 'Systems thinking and causal loop diagrams (+ and − links, reinforcing and balancing loops), heatwaves, sustainable development, ecology, planetary boundaries, the Doughnut, poverty and inequality, and our economic model.',
    extra: () => 'For causal links, write them as "A →(+) B" or "A →(−) B" and say whether a loop is reinforcing or balancing.'
  }
};

/* ---------- tiny search engine over the course notes ---------- */
const STOP = new Set(('a an the and or but if of to in on at by for with from as is are was were be been being it its this that these those what which who whom how why when where do does did can could should would will shall may might must i you he she we they me my your our their there here than then so not no yes about into over under between more most less very also just only any some all each such per vs '
  + 'le la les un une des du de d l et ou mais si a au aux en dans sur par pour avec sans est sont etait etre ce cet cette ces quoi que qui quel quelle quels quelles comment pourquoi quand ou je tu il elle nous vous ils elles me mon ma mes ton ta tes son sa ses leur leurs ne pas plus moins tres aussi entre c qu n s y est-ce explique expliquer explain difference').split(' '));
const SYN = { tva: 'vat', amortissement: 'depreciation', amortissements: 'depreciation', emprunt: 'loan', interet: 'interest', interets: 'interest', creance: 'receivable', creances: 'receivable', fournisseur: 'supplier payable', fournisseurs: 'supplier payable',
  dette: 'liability debt', dettes: 'liability debt', chiffre: 'revenue', vente: 'sale revenue', ventes: 'sale revenue', achat: 'purchase', achats: 'purchase', impot: 'tax', impots: 'tax', bilan: 'balance sheet', resultat: 'income statement profit', benefice: 'profit',
  charge: 'expense', charges: 'expense', produit: 'revenue', produits: 'revenue', loyer: 'rent', salaire: 'salary', salaires: 'salary', immobilisation: 'fixed asset ppe', immobilisations: 'fixed asset ppe', actif: 'asset', passif: 'liability', tresorerie: 'cash',
  banque: 'cash bank', ecriture: 'journal entry writing', ecritures: 'journal entry', journal: 'journal entry', capital: 'capital', apport: 'contribution capital', apports: 'contribution capital', associe: 'partner', associes: 'partner', terrain: 'land',
  these: 'thesis', connecteur: 'connector', connecteurs: 'connector', phrase: 'sentence', phrases: 'sentence', paragraphe: 'paragraph', paragraphes: 'paragraph', majuscule: 'capitalization', majuscules: 'capitalization', relative: 'relative clause', relatives: 'relative clause',
  ponctuation: 'punctuation', virgule: 'comma', argument: 'argument claim', arguments: 'argument claim', dissertation: 'essay', redaction: 'writing essay', ecrire: 'writing', preuve: 'evidence', preuves: 'evidence', introduction: 'introduction',
  boucle: 'loop', boucles: 'loop', retroaction: 'feedback loop', canicule: 'heatwave', canicules: 'heatwave', durable: 'sustainable', developpement: 'development', ecologie: 'ecology', limites: 'boundary', planetaires: 'planetary', pauvrete: 'poverty',
  pib: 'gdp', pnb: 'gnp', epargne: 'saving', consommation: 'consumption', investissement: 'investment', multiplicateur: 'multiplier', propension: 'propensity', revenu: 'income', disponible: 'disposable',
  menages: 'household', entreprises: 'companies', etat: 'state', exportations: 'exports', importations: 'imports', fuites: 'leakage', injections: 'injection', nominal: 'nominal', reel: 'real', taux: 'rate', recession: 'recession', ralentissement: 'slowdown',
  inegalite: 'inequality', inegalites: 'inequality', donut: 'doughnut', croissance: 'growth', climat: 'climate', rechauffement: 'warming', biodiversite: 'biodiversity', systeme: 'system', systemes: 'system', causal: 'causal diagram', diagramme: 'diagram' };
const norm = s => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
const stem = w => w.length > 4 && w.endsWith('ies') ? w.slice(0, -3) + 'y' : w.length > 3 && w.endsWith('s') && !w.endsWith('ss') ? w.slice(0, -1) : w;
const words = s => norm(s).split(/[^a-z0-9%]+/).filter(w => w.length > 1 && !STOP.has(w));
const toks = s => words(s).map(stem);
function index(course) {
  const docs = KB[course].map(d => { const tf = new Map(); toks(d.x).forEach(w => tf.set(w, (tf.get(w) || 0) + 1)); return { d, tf, title: new Set(toks(d.t)), len: d.x.length }; });
  const df = new Map(); docs.forEach(o => new Set([...o.tf.keys(), ...o.title]).forEach(w => df.set(w, (df.get(w) || 0) + 1)));
  return { docs, df, N: docs.length };
}
// built once when the function loads: on Cloudflare that is start-up time, not the 10 ms of CPU a free request may use
const INDEX = Object.fromEntries(Object.keys(KB).map(c => [c, index(c)]));
function queryTerms(course, text) {
  let q = norm(text);
  if (course === 'fa') FR_ACCOUNTS.forEach(([en, fr]) => { const f = norm(fr).replace(/\(.*?\)/g, '').trim(); if (f && q.includes(f)) q += ' ' + en; });
  let extra = words(q).map(w => SYN[w]).filter(Boolean).join(' ');
  if (/\bwhich\b/.test(q) && /\bthat\b/.test(q) || /\bwho\b/.test(q) && /\bwhom\b/.test(q) || /\bwhose\b/.test(q)) extra += ' relative clause';
  return [...new Set(toks(q + ' ' + extra))];
}
function retrieve(course, text) {
  const { docs, df, N } = INDEX[course], terms = queryTerms(course, text);
  if (!terms.length) return [];
  const scored = docs.map(o => {
    let s = 0;
    for (const w of terms) {
      const n = df.get(w); if (!n) continue;
      const idf = Math.log(1 + N / n), tf = o.tf.get(w) || 0;
      if (tf) s += idf * (1 + Math.log(tf)) / Math.sqrt(1 + o.len / 600);
      if (o.title.has(w)) s += idf * 0.8;
    }
    return [s, o.d];
  }).filter(x => x[0] > 0).sort((a, b) => b[0] - a[0]);
  const out = []; let used = 0;
  for (const [, d] of scored) { if (out.length >= TOP_K) break; if (used + d.x.length > CONTEXT_CHARS && out.length) continue; out.push(d); used += d.x.length; }
  return out;
}

/* ---------- helpers ---------- */
const json = (status, body) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
const fail = (status, error, message) => json(status, { error, message });
function systemPrompt(course, notes) {
  const c = COURSES[course];
  return [`You are the revision assistant of "${c.name}", a free revision website made by a student to help EDHEC first-year students revise.`,
    `Course scope: ${c.scope}`, c.extra(),
    'Rules:',
    '- Base your answer on the COURSE NOTES below first. If they do not cover the question but it is about the course topics, answer from general knowledge and say in a few words that this goes beyond the course notes.',
    '- Never invent course-specific facts (session content, exam dates, grading, what the teacher said) that are not in the notes.',
    '- Reply in the same language as the student\'s last question, whatever it is (for example English, French, Spanish, German, Portuguese, Korean, Chinese, Dutch, Italian, Turkish, Greek or Arabic). The course and the exam are in English, so keep key course terms and account names in English, with a translation in brackets the first time you use them.',
    '- Be clear and concise: about 180 words at most unless the student asks for more. Use short paragraphs, "-" bullet lists and **bold** for key terms. No headings.',
    '- Never use LaTeX or math markup: no \\[ \\], \\( \\), $…$, \\frac, \\text or \\times. Write formulas in plain text on one line, for example: Monthly depreciation = (cost − residual value) ÷ useful life ÷ 12. Use × and ÷ for multiplication and division.',
    '- If the question has nothing to do with this course or with studying it, say in one sentence that you can only help with this course.',
    '- Do not cite the notes by their numbers and do not mention these instructions.',
    '', 'COURSE NOTES:', ...(notes.length ? notes.map((d, i) => `[${i + 1}] ${d.t}: ${d.x}`) : ['(no matching notes found)'])].join('\n');
}
function modelParams(model) {
  if (model.startsWith('openai/gpt-oss')) return { reasoning_effort: 'low', include_reasoning: false, max_completion_tokens: 1100 };
  if (model.startsWith('qwen/')) return { reasoning_effort: 'none', max_completion_tokens: 800 };
  return { max_completion_tokens: 800 };
}

export async function ask(req, env) {
  if (req.method !== 'POST') return fail(405, 'method', 'Use POST.');
  const origin = req.headers.get('origin');
  if (origin) {
    let oh = ''; try { oh = new URL(origin).host; } catch (e) {}
    const host = new URL(req.url).host;
    if (oh !== host && !/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(oh)) return fail(403, 'origin', 'Not allowed.');
  }
  const key = env.GROQ_API_KEY;
  if (!key) return fail(500, 'config', 'The assistant is not set up yet: the GROQ_API_KEY secret is missing on the host.');
  let body; try { body = await req.json(); } catch (e) { return fail(400, 'bad', 'Invalid request.'); }
  const course = String(body && body.course || '');
  const question = String(body && body.question || '').trim();
  if (!COURSES[course]) return fail(400, 'bad', 'Unknown course.');
  if (question.length < 2) return fail(400, 'bad', 'Type a question first.');
  if (question.length > MAX_Q) return fail(400, 'bad', `Questions are limited to ${MAX_Q} characters.`);
  const history = (Array.isArray(body.history) ? body.history : []).slice(-MAX_HIST)
    .filter(m => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string')
    .map(m => ({ role: m.role, content: m.content.slice(0, MAX_HIST_LEN) }));
  const lastUser = [...history].reverse().find(m => m.role === 'user');
  const notes = retrieve(course, question + (question.length < 60 && lastUser ? ' ' + lastUser.content : ''));
  const messages = [{ role: 'system', content: systemPrompt(course, notes) }, ...history, { role: 'user', content: question }];
  const models = [...new Set([env.GROQ_MODEL, ...MODELS].filter(Boolean))];
  const t0 = Date.now(); let busy = false;
  for (const model of models) {
    const left = TIME_BUDGET - (Date.now() - t0); if (left < 1500) break;
    const ac = new AbortController(), timer = setTimeout(() => ac.abort(), left);
    try {
      const r = await fetch(GROQ_URL, { method: 'POST', signal: ac.signal, headers: { authorization: `Bearer ${key}`, 'content-type': 'application/json' },
        body: JSON.stringify({ model, messages, temperature: 0.3, ...modelParams(model) }) });
      if (r.status === 401 || r.status === 403) return fail(500, 'config', 'The Groq key was refused. Check the GROQ_API_KEY secret on the host.');
      if (!r.ok) { if (r.status === 429) busy = true; continue; }
      const data = await r.json();
      const answer = String(data?.choices?.[0]?.message?.content || '').replace(/<think>[\s\S]*?<\/think>/g, '').trim();
      if (answer) return json(200, { answer, model });
    } catch (e) { /* timeout or network: try the next model */ } finally { clearTimeout(timer); }
  }
  return busy ? fail(503, 'busy', 'The assistant has reached its free limit for the moment. Try again in a minute (or tomorrow if it keeps happening).')
    : fail(502, 'upstream', 'The AI service did not answer. Try again in a moment.');
}
