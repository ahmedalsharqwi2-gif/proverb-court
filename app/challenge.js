// challenge.js — Belief Challenge: predict first, reveal, learn, summarise.
// Progress lives in this browser only (localStorage, key below). No accounts, nothing is sent anywhere.
// Scoring is a plain tally of matches. It is a learning aid, not a measure of anyone's ability.
// Inconclusive is a real answer, never counted as "false".

import { t, getLang, formatNumber, formatPct, placeName, translations } from './i18n.js';

const BASE_KEY = 'pc-challenge-v1';
let KEY = BASE_KEY;
const PREDS = ['supported', 'not_supported', 'inconclusive', 'not_testable'];
export const CHALLENGE_IDS = ['C1', 'C2', 'C3', 'UK2', 'G1', 'UK1', 'C6'];
let ORDER = CHALLENGE_IDS;

/** Restrict the challenge to a class-activity subset (ids from a link). Null or empty restores all seven. */
export function setChallengeCases(list) {
  const ids = (list || []).filter((x) => CHALLENGE_IDS.includes(x));
  const ordered = CHALLENGE_IDS.filter((x) => ids.includes(x));
  if (!ordered.length || ordered.length === CHALLENGE_IDS.length) { ORDER = CHALLENGE_IDS; KEY = BASE_KEY; return; }
  ORDER = ordered; KEY = BASE_KEY + ':' + ordered.join('.');
}
export const challengeCases = () => (ORDER.length === CHALLENGE_IDS.length ? [] : ORDER.slice());

Object.assign(translations.en, {
  'ch.title': 'Belief Challenge',
  'ch.intro': 'Read a saying, say what you think the weather record shows, then see the verdict. Your answers stay in this browser.',
  'ch.start': 'Start the challenge', 'ch.resume': 'Continue', 'ch.reset': 'Reset progress', 'ch.replay': 'Play again',
  'ch.progress': 'Case {i} of {n}',
  'ch.saying': 'The saying', 'ch.claim': 'What would be tested', 'ch.place': 'Place',
  'ch.predict': 'What will the evidence say?',
  'ch.p.supported': 'Supported', 'ch.p.not_supported': 'Not supported', 'ch.p.inconclusive': 'Inconclusive', 'ch.p.not_testable': 'Not testable',
  'ch.p.hint.supported': 'The data back the saying.', 'ch.p.hint.not_supported': 'The data do not back it.', 'ch.p.hint.inconclusive': 'The data cannot tell.', 'ch.p.hint.not_testable': 'Weather data cannot test it.',
  'ch.yrs.few': 'years', 'ch.yrs.many': 'years',
  'ch.numbers.tercile': '{hit} of {cn} qualifying years had the predicted outcome ({rate}). 95% interval {lo} to {hi}. Chance rate {chance}.',
  'ch.numbers.diff': 'Years when the trigger happened: {cn}. Outcome rate in those years: {rate}. Outcome rate in all years: {base}. Difference: {d} {pts}, 95% interval {lo} to {hi} {pts2}.',
  'ch.numbers.share': 'Trigger years: {cn} of {n}. Mean share of days in the wind sector in trigger years: {a}. In other years: {b}. Difference: {d} {pts}, 95% interval {lo} to {hi} {pts2}.',
  'ch.pts': 'percentage points',
  'ch.pts.few': 'percentage points',
  'ch.rule.rate': 'Published rule: supported needs a rate of at least {min} and at least {lift} times the chance rate. Below {part} is not supported. In between is partially supported, which is not one of the four calls offered here.',
  'ch.rule.tercile': 'Published rule: supported if the whole interval is above one third (the chance rate), not supported if it is wholly below, otherwise inconclusive.',
  'ch.rule.diff': 'Published rule: supported if the whole interval for the difference is above zero, not supported if it is wholly below zero, otherwise inconclusive.',
  'ch.rule.share': 'Published rule: supported if the whole interval for the difference in mean share of days is above zero, not supported if it is wholly below zero, otherwise inconclusive.',
  'ch.class': 'This is a class activity. Your teacher chose the cases.',
  'ch.sealed': 'The verdict is sealed until you answer.',
  'ch.yours': 'Your call', 'ch.verdict': 'Verdict',
  'ch.match': 'Your call matched the verdict.', 'ch.nomatch': 'Your call differed from the verdict.',
  'ch.uncertain': 'The data could not decide here. Calling it supported or not supported treats an open question as settled.',
  'ch.cautious': 'The data gave a clear answer here. Calling it inconclusive was more cautious than the evidence needed.',
  'ch.numbers': '{hit} of {n} years met the definition ({rate}). 95% interval {lo} to {hi}. Chance rate {chance}.',
  'ch.nonum': 'No number is computed for this saying, because it is not about weather.',
  'ch.learn.supported': 'Evidence: the result met the published rule for this saying. That backs the rule as written, not the saying in every sense.',
  'ch.learn.not_supported': 'Evidence: the result did not meet the published rule. A result can be above chance and still not meet it, and a saying can be loved and still not show up in the data.',
  'ch.learn.inconclusive': 'Uncertainty: the interval includes the comparison value (chance, or no difference), so these years cannot tell a real pattern from luck.',
  'ch.learn.not_testable': 'Hypothesis: a saying must become a measurable rule before data can test it. This one is about farming, not weather.',
  'ch.open': 'Open the full case', 'ch.next': 'Next case', 'ch.finish': 'See the summary',
  'ch.sum.title': 'Your summary',
  'ch.sum.done': 'Cases completed: {n} of {total}.',
  'ch.sum.match': 'Calls that matched the verdict: {n}.',
  'ch.sum.unc': 'Cases where your read of the uncertainty differed from the data: {n}.',
  'ch.sum.none': 'None.',
  'ch.sum.unexpected': 'Results that differed from your call',
  'ch.sum.revisit': 'Revisit',
  'ch.sum.lab': 'Try next in the Science Lab',
  'ch.sum.labText': 'Pick a saying where your call differed from the verdict and write your own version of its rule, then predict and run it.',
  'ch.sum.lab.btn': 'Open the Science Lab',
  'ch.sum.note': 'This is a learning tally, not a score of ability. A call that matches is not proof you reasoned well, and one that differs is not a mistake in reasoning.',
  'ch.concepts': 'Ideas behind the challenge',
  'ch.c.hyp': 'Hypothesis: a saying becomes a rule that data can test.',
  'ch.c.evid': 'Evidence: the same rule is run on the weather record, 1950 to 2025.',
  'ch.c.base': 'Baseline: what chance alone would give.',
  'ch.c.ci': 'Interval: the range the true rate plausibly sits in.',
  'ch.c.cause': 'Correlation is not causation: a pattern does not say why.',
  'ch.c.unc': 'Uncertainty: "the data cannot tell" is a real answer.',
  'ch.c.bias': 'Confirmation bias: we remember the hits and forget the misses.',
});
Object.assign(translations.ar, {
  'ch.title': 'تحدّي القناعات',
  'ch.intro': 'اقرأ المثل، وقل ما تظن أن سجل الطقس يُظهره، ثم شاهد الحكم. إجاباتك تبقى في هذا المتصفح.',
  'ch.start': 'ابدأ التحدي', 'ch.resume': 'تابع', 'ch.reset': 'امسح التقدم', 'ch.replay': 'العب مرة أخرى',
  'ch.progress': 'القضية {i} من {n}',
  'ch.saying': 'المثل', 'ch.claim': 'ما الذي سيُختبر', 'ch.place': 'المكان',
  'ch.predict': 'ماذا ستقول الأدلة؟',
  'ch.p.supported': 'مدعوم', 'ch.p.not_supported': 'غير مدعوم', 'ch.p.inconclusive': 'غير حاسم', 'ch.p.not_testable': 'لا يُختبر',
  'ch.p.hint.supported': 'البيانات تؤيد المثل.', 'ch.p.hint.not_supported': 'البيانات لا تؤيده.', 'ch.p.hint.inconclusive': 'البيانات لا تحسم.', 'ch.p.hint.not_testable': 'بيانات الطقس لا تختبره.',
  'ch.yrs.few': 'سنوات', 'ch.yrs.many': 'سنة',
  'ch.numbers.tercile': '{hit} من {cn} {yrs} مستوفية للشرط جاءت بالنتيجة المتوقعة ({rate}). فاصل الثقة ٩٥٪ من {lo} إلى {hi}. نسبة الصدفة {chance}.',
  'ch.numbers.diff': 'سنوات تحقق المُحفِّز: {cn}. نسبة تحقق النتيجة في هذه السنوات: {rate}. وفي كل السنوات: {base}. الفرق: {d} {pts}، وفاصل الثقة ٩٥٪ من {lo} إلى {hi} {pts2}.',
  'ch.numbers.share': 'سنوات المُحفِّز: {cn} من {n}. متوسط نسبة الأيام في قطاع اتجاه الرياح في سنوات المُحفِّز: {a}. وفي بقية السنوات: {b}. الفرق: {d} {pts}، وفاصل الثقة ٩٥٪ من {lo} إلى {hi} {pts2}.',
  'ch.pts': 'نقطة مئوية',
  'ch.pts.few': 'نقاط مئوية',
  'ch.rule.rate': 'القاعدة المنشورة: يُعدّ المثل مدعومًا إذا بلغت النسبة {min} على الأقل، ولم تقل عن نسبة الصدفة مضروبةً في {lift}. وما دون {part} غير مدعوم، وما بينهما مدعوم جزئيًا، وهو ليس من الإجابات الأربع المتاحة هنا.',
  'ch.rule.tercile': 'القاعدة المنشورة: مدعوم إذا وقع الفاصل كله فوق الثلث (نسبة الصدفة)، وغير مدعوم إذا وقع كله تحته، وإلا فغير حاسم.',
  'ch.rule.diff': 'القاعدة المنشورة: مدعوم إذا وقع فاصل الفرق كله فوق الصفر، وغير مدعوم إذا وقع كله تحت الصفر، وإلا فغير حاسم.',
  'ch.rule.share': 'القاعدة المنشورة: مدعوم إذا وقع فاصل الفرق في متوسط نسبة الأيام كله فوق الصفر، وغير مدعوم إذا وقع كله تحت الصفر، وإلا فغير حاسم.',
  'ch.class': 'هذا نشاط في الفصل، والقضايا من اختيار المعلم أو المعلمة.',
  'ch.sealed': 'الحكم مختوم حتى تجيب.',
  'ch.yours': 'إجابتك', 'ch.verdict': 'الحكم',
  'ch.match': 'إجابتك طابقت الحكم.', 'ch.nomatch': 'إجابتك اختلفت عن الحكم.',
  'ch.uncertain': 'البيانات لم تحسم هنا. أن تعدّ المثل مدعومًا أو غير مدعوم يعني أنك تعامل مسألة مفتوحة كأنها محسومة.',
  'ch.cautious': 'البيانات أعطت جوابًا واضحًا هنا. اختيار «غير حاسم» كان أحذر مما تحتاجه الأدلة.',
  'ch.numbers': '{hit} من {n} سنة حققت التعريف ({rate}). فاصل الثقة ٩٥٪ من {lo} إلى {hi}. نسبة الصدفة {chance}.',
  'ch.nonum': 'لا تُحسب أرقام لهذا المثل، لأنه لا يتعلق بالطقس.',
  'ch.learn.supported': 'الدليل: النتيجة استوفت القاعدة المنشورة لهذا المثل. هذا يؤيد القاعدة كما كُتبت، وليس المثل بكل معانيه.',
  'ch.learn.not_supported': 'الدليل: النتيجة لم تستوف القاعدة المنشورة، وقد تكون فوق نسبة الصدفة ولا تستوفيها. قد يكون المثل محبوبًا ولا يظهر في البيانات.',
  'ch.learn.inconclusive': 'عدم اليقين: الفاصل يشمل قيمة المقارنة (نسبة الصدفة أو انعدام الفرق)، فهذه السنوات لا تفرّق بين نمط حقيقي ومصادفة.',
  'ch.learn.not_testable': 'الفرضية: يجب أن يصير المثل قاعدة قابلة للقياس قبل أن تختبره البيانات. هذا المثل عن الزراعة، وليس عن الطقس.',
  'ch.open': 'افتح القضية كاملة', 'ch.next': 'القضية التالية', 'ch.finish': 'شاهد الملخص',
  'ch.sum.title': 'ملخصك',
  'ch.sum.done': 'القضايا المكتملة: {n} من {total}.',
  'ch.sum.match': 'الإجابات المطابقة للحكم: {n}.',
  'ch.sum.unc': 'قضايا اختلف فيها تقديرك لعدم اليقين عن البيانات: {n}.',
  'ch.sum.none': 'لا شيء.',
  'ch.sum.unexpected': 'نتائج اختلفت عن إجابتك',
  'ch.sum.revisit': 'راجع',
  'ch.sum.lab': 'جرّب بعد ذلك في معمل العلوم',
  'ch.sum.labText': 'اختر مثلًا اختلفت إجابتك فيه عن الحكم، واكتب نسختك من قاعدته، ثم توقّع وشغّل.',
  'ch.sum.lab.btn': 'افتح معمل العلوم',
  'ch.sum.note': 'هذه حصيلة للتعلم، وليست درجة على قدرتك. الإجابة المطابقة ليست دليلًا على جودة تفكيرك، والمختلفة ليست خطأ في التفكير.',
  'ch.concepts': 'الأفكار وراء التحدي',
  'ch.c.hyp': 'الفرضية: المثل يصير قاعدة تختبرها البيانات.',
  'ch.c.evid': 'الدليل: القاعدة نفسها تُطبَّق على سجل الطقس من ١٩٥٠ إلى ٢٠٢٥.',
  'ch.c.base': 'خط الأساس: ما كانت ستعطيه الصدفة وحدها.',
  'ch.c.ci': 'فاصل الثقة: المدى الذي يُرجَّح أن تقع فيه النسبة الحقيقية.',
  'ch.c.cause': 'الارتباط ليس سببية: النمط لا يقول لماذا.',
  'ch.c.unc': 'عدم اليقين: «البيانات لا تحسم» إجابة حقيقية.',
  'ch.c.bias': 'تحيّز التأكيد: نتذكر المرات التي صدق فيها المثل وننسى التي لم يصدق فيها.',
});

const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
const fill = (s, o) => s.replace(/\{(\w+)\}/g, (_, k) => o[k]);

function load() { try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && Array.isArray(s.answers)) return s; } catch (_) { /* fall through */ } return { answers: [], done: false, started: false }; }
function save(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (_) { /* private mode: progress just won't persist */ } }

export function caseFor(ctx, id) {
  const claim = ctx.claims.find((c) => c.id === id);
  if (!claim) return null;
  const interp = (claim.interpretations || [])[0] || null;
  const place = (claim.places || [])[0] || null;
  const v = interp ? ctx.verdicts[`${id}/${interp.id}/${place}`] : ctx.verdicts[id];
  return v ? { claim, interp, place, v } : null;
}

/** Pure: how a prediction relates to a verdict. */
export function judge(pred, verdictKey) {
  if (pred === verdictKey) return { match: true, note: null };
  if (verdictKey === 'inconclusive' && (pred === 'supported' || pred === 'not_supported')) return { match: false, note: 'uncertain' };
  if (pred === 'inconclusive') return { match: false, note: 'cautious' };
  return { match: false, note: null };
}

export function renderChallenge(root, ctx) {
  const S = load();
  const cases = ORDER.map((id) => caseFor(ctx, id)).filter(Boolean);
  root.textContent = '';
  root.append(el('h1', 'lab-title', t('ch.title')));
  const rerender = () => ctx.actions.refreshChallenge();
  const reset = () => { save({ answers: [], done: false, started: false }); rerender(); };

  if (!S.started) {
    root.append(el('p', 'lab-intro', t('ch.intro')));
    if (ORDER.length !== CHALLENGE_IDS.length) root.append(el('p', 'lab-small', t('ch.class')));
    const b = el('button', 'btn btn-primary lab-run', t('ch.start')); b.type = 'button';
    b.addEventListener('click', () => { save({ answers: [], done: false, started: true, reveal: false }); rerender(); });
    root.append(b, concepts());
    return;
  }
  if (S.reveal && S.answers.length) return reveal(root, ctx, S, cases, reset, rerender);
  if (S.done || S.answers.length >= cases.length) return summary(root, ctx, S, cases, reset, rerender);

  const i = S.answers.length;
  const c = cases[i];
  const box = el('section', 'ch-card');
  box.append(el('p', 'lab-small', fill(t('ch.progress'), { i: formatNumber(i + 1), n: formatNumber(cases.length) })));
  const ar = getLang() === 'ar';
  const proverb = el('p', 'ch-proverb', ar ? c.claim.text_ar : c.claim.text_en);
  box.append(el('h2', 'lab-h3', t('ch.saying')), proverb);
  if (c.interp) box.append(el('h3', 'lab-h3', t('ch.claim')), el('p', null, ar ? c.interp.label_ar : c.interp.label_en));
  if (c.place) box.append(el('p', 'lab-small', `${t('ch.place')}: ${placeName(c.place)}`));
  box.append(el('h3', 'lab-h3', t('ch.predict')));
  const row = el('div', 'ch-preds');
  for (const p of PREDS) {
    const b = el('button', 'ch-pred'); b.type = 'button';
    b.append(el('span', 'ch-pred-name', t('ch.p.' + p)), el('span', 'ch-pred-hint', t('ch.p.hint.' + p)));
    b.addEventListener('click', () => { S.answers.push({ id: c.claim.id, pred: p }); S.reveal = true; save(S); rerender(); });
    row.append(b);
  }
  box.append(row, el('p', 'ch-sealed', t('ch.sealed')));
  root.append(box);
  const bar = el('p'); const r = el('button', 'btn btn-ghost', t('ch.reset')); r.type = 'button'; r.addEventListener('click', reset); bar.append(r); root.append(bar);
}

function concepts() {
  const d = el('section', 'ch-concepts'); d.append(el('h2', 'lab-h3', t('ch.concepts')));
  const ul = el('ul', 'lab-list'); for (const k of ['hyp', 'evid', 'base', 'ci', 'cause', 'unc', 'bias']) ul.append(el('li', null, t('ch.c.' + k)));
  d.append(ul); return d;
}

function summary(root, ctx, S, cases, reset, rerender) {
  const rows = S.answers.map((a) => { const c = cases.find((x) => x.claim.id === a.id); return c ? { a, c, j: judge(a.pred, c.v.verdict_key) } : null; }).filter(Boolean);
  root.append(el('h2', 'lab-h', t('ch.sum.title')));
  const unc = rows.filter((r) => r.j.note === 'uncertain');
  root.append(el('p', null, fill(t('ch.sum.done'), { n: formatNumber(rows.length), total: formatNumber(cases.length) })));
  root.append(el('p', null, fill(t('ch.sum.match'), { n: formatNumber(rows.filter((r) => r.j.match).length) })));
  root.append(el('p', null, fill(t('ch.sum.unc'), { n: formatNumber(unc.length) })));
  root.append(el('p', 'lab-small', t('ch.sum.note')));

  const ar = getLang() === 'ar';
  const diff = rows.filter((r) => !r.j.match);
  root.append(el('h3', 'lab-h3', t('ch.sum.unexpected')));
  if (!diff.length) root.append(el('p', 'lab-small', t('ch.sum.none')));
  const ul = el('ul', 'ch-list');
  for (const r of diff) {
    const li = el('li');
    li.append(el('strong', null, ar ? r.c.claim.text_ar : r.c.claim.text_en), el('br'),
      document.createTextNode(`${t('ch.yours')}: ${t('ch.p.' + r.a.pred)} · ${t('ch.verdict')}: ${t('verdict.' + r.c.v.verdict_key)}. `));
    if (r.j.note) li.append(document.createTextNode(t(r.j.note === 'uncertain' ? 'ch.uncertain' : 'ch.cautious')));
    const o = el('button', 'btn', `${t('ch.sum.revisit')}: ${t('ch.open')}`); o.type = 'button'; o.addEventListener('click', () => ctx.actions.openClaim(r.c.claim.id)); li.append(el('br'), o);
    ul.append(li);
  }
  root.append(ul);
  root.append(el('h3', 'lab-h3', t('ch.sum.lab')), el('p', null, t('ch.sum.labText')));
  const lb = el('button', 'btn', t('ch.sum.lab.btn')); lb.type = 'button'; lb.addEventListener('click', () => document.getElementById('nav-lab')?.click()); root.append(lb);
  root.append(concepts());
  const rp = el('p', 'ch-actions'); const a = el('button', 'btn', t('ch.replay')); a.type = 'button'; a.addEventListener('click', () => { save({ answers: [], done: false, started: true, reveal: false }); rerender(); });
  const b = el('button', 'btn btn-ghost', t('ch.reset')); b.type = 'button'; b.addEventListener('click', reset); rp.append(a, b); root.append(rp);
}

const few = (n) => Number.isInteger(n) && n >= 3 && n <= 10;
const ptsWord = (x) => t(few(Math.round(Math.abs(x * 1000)) / 10) ? 'ch.pts.few' : 'ch.pts');
const pts1 = (x) => `\u200E${x > 0 ? '+' : (x < 0 ? '\u2212' : '')}${formatNumber(Math.abs(x * 100).toFixed(1).replace(/\.0$/, ''))}\u200E`;

/** Family of decision rule, from the interpretation's metric aggregation. */
export function ruleFamily(interp) {
  const a = interp && interp.metric && interp.metric.aggregation;
  if (a === 'conditional_share') return 'share';
  if (a === 'tercile_conditional') return 'tercile';
  if (a === 'conditional') return 'diff';
  return 'rate';
}

/** Numbers + rule lines for a revealed case, matched to the engine's rule for that claim. */
export function numberLines(c) {
  const v = c.v; const vk = v.verdict_key;
  if (vk === 'not_testable' || vk === 'insufficient_data' || !v.n) return [t('ch.nonum')];
  const fam = ruleFamily(c.interp); const out = [];
  if (fam === 'rate') {
    out.push(fill(t('ch.numbers'), { hit: formatNumber(v.hitYears), n: formatNumber(v.n), rate: formatPct(v.hitRate, 0), lo: formatPct(v.lower, 0), hi: formatPct(v.upper, 0), chance: formatPct(v.chance_baseline, 1) }));
    const r = c.interp.verdict_rules;
    out.push(fill(t('ch.rule.rate'), { min: formatPct(r.supported_min, 0), lift: formatNumber(r.min_lift_over_chance), part: formatPct(r.partial_min, 0) }));
  } else if (fam === 'tercile') {
    out.push(fill(t('ch.numbers.tercile'), { yrs: t(few(v.cond_n) ? 'ch.yrs.few' : 'ch.yrs.many'), hit: formatNumber(v.lion_lamb_hits), cn: formatNumber(v.cond_n), rate: formatPct(v.p_lamb_given_lion, 0), lo: formatPct(v.lower, 0), hi: formatPct(v.upper, 0), chance: formatPct(v.chance_baseline, 1) }));
    out.push(t('ch.rule.tercile'));
  } else if (fam === 'diff') {
    out.push(fill(t('ch.numbers.diff'), { cn: formatNumber(v.n), rate: formatPct(v.conditional_rate, 1), base: formatPct(v.base_rate, 1), d: pts1(v.diff_estimate), lo: pts1(v.diff_lower), hi: pts1(v.diff_upper), pts: ptsWord(v.diff_estimate), pts2: ptsWord(v.diff_upper) }));
    out.push(t('ch.rule.diff'));
  } else {
    out.push(fill(t('ch.numbers.share'), { cn: formatNumber(v.cond_n), n: formatNumber(v.n), a: formatPct(v.trigger_mean_share, 1), b: formatPct(v.nontrigger_mean_share, 1), d: pts1(v.welch_diff), lo: pts1(v.welch_lower), hi: pts1(v.welch_upper), pts: ptsWord(v.welch_diff), pts2: ptsWord(v.welch_upper) }));
    out.push(t('ch.rule.share'));
  }
  return out;
}

function reveal(root, ctx, S, cases, reset, rerender) {
  const a = S.answers[S.answers.length - 1];
  const c = cases.find((x) => x.claim.id === a.id);
  const ar = getLang() === 'ar';
  const j = judge(a.pred, c.v.verdict_key);
  const box = el('section', 'ch-card');
  box.append(el('p', 'lab-small', fill(t('ch.progress'), { i: formatNumber(S.answers.length), n: formatNumber(cases.length) })));
  box.append(el('p', 'ch-proverb', ar ? c.claim.text_ar : c.claim.text_en));
  const vk = c.v.verdict_key;
  const stamp = el('p', 'ch-verdict ch-verdict-' + vk, `${t('ch.verdict')}: ${t('verdict.' + vk)}`);
  box.append(stamp, el('p', null, `${t('ch.yours')}: ${t('ch.p.' + a.pred)}`), el('p', 'ch-match', t(j.match ? 'ch.match' : 'ch.nomatch')));
  if (j.note) box.append(el('p', null, t(j.note === 'uncertain' ? 'ch.uncertain' : 'ch.cautious')));
  const v = c.v;
  for (const line of numberLines(c)) box.append(el('p', 'lab-small', line));
  box.append(el('p', 'lab-concl', t('ch.learn.' + vk)));
  const row = el('p', 'ch-actions');
  const o = el('button', 'btn', t('ch.open')); o.type = 'button'; o.addEventListener('click', () => ctx.actions.openClaim(c.claim.id));
  const last = S.answers.length >= cases.length;
  const n = el('button', 'btn btn-primary', t(last ? 'ch.finish' : 'ch.next')); n.type = 'button';
  n.addEventListener('click', () => { S.reveal = false; if (last) S.done = true; save(S); rerender(); window.scrollTo({ top: 0 }); });
  row.append(n, o); box.append(row); root.append(box);
}
