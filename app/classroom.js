// classroom.js — Classroom mode: pick cases, share one link, print a worksheet and an answer sheet.
// Static only. No accounts, no student data is collected, stored or sent anywhere.
// The class link is just the Belief Challenge with a list of case ids in the URL hash.

import { t, getLang, formatNumber, placeName, translations } from './i18n.js';
import { CHALLENGE_IDS, caseFor, numberLines } from './challenge.js';

const PREDS = ['supported', 'not_supported', 'inconclusive', 'not_testable'];
let SEL = CHALLENGE_IDS.slice();
let SHEET = 'worksheet';

Object.assign(translations.en, {
  'cl.title': 'Classroom mode',
  'cl.intro': 'Pick cases, share one link and print a worksheet and an answer sheet. No accounts. The app does not collect student names or answers, and does not send them anywhere.',
  'cl.objectives': 'Learning objectives',
  'cl.obj.hyp': 'Hypothesis formation: turn a saying into a rule that data can test.',
  'cl.obj.evid': 'Evidence interpretation: read a rate, a chance baseline and an interval together.',
  'cl.obj.unc': 'Statistical uncertainty: tell when the data cannot decide.',
  'cl.obj.crit': 'Critical thinking: tell a well-loved saying from a tested claim.',
  'cl.obj.heritage': 'Cultural heritage: treat sayings as living knowledge, not as errors to correct.',
  'cl.obj.climate': 'Climate literacy: know what reanalysis data can and cannot say about weather.',
  'cl.pick': 'Choose the cases',
  'cl.all': 'Select all', 'cl.none': 'Clear',
  'cl.selected': '{n} of {total} cases selected.',
  'cl.nocase': 'Pick at least one case.',
  'cl.link': 'Class link',
  'cl.linknote': 'Students answer before the verdict is shown. Their answers stay in their own browser. Teachers do not see them.',
  'cl.copy': 'Copy link', 'cl.copied': 'Link copied', 'cl.open': 'Open as students see it',
  'cl.sheets': 'Printable sheets',
  'cl.ws': 'Worksheet', 'cl.ans': 'Answer sheet',
  'cl.print': 'Print or save as PDF',
  'cl.paper.ws': 'Class worksheet',
  'cl.paper.ans': 'Answer and explanation sheet',
  'cl.name': 'Name', 'cl.date': 'Date',
  'cl.before': 'Before you start: in your own words, what would you need to see in weather data to call a saying supported?',
  'cl.case': 'Case {i}',
  'cl.tick': 'Your prediction (tick one)',
  'cl.why': 'Why do you think so?',
  'cl.wsnote': 'Decide before anyone looks at the answer sheet. Inconclusive is a real answer.',
  'cl.verdict': 'Published verdict',
  'cl.numbers': 'Numbers and rule',
  'cl.learn': 'What it teaches',
  'cl.discuss': 'Discussion prompts',
  'cl.d1': 'What would count as strong evidence? If you could check only one year of data, which year, and why that one?',
  'cl.d2': 'A saying can be loved and still not show up in the data. Does that make it wrong? What else might it be doing?',
  'cl.d3': 'Which case did the data leave open? What data would you need to close it?',
  'cl.ansnote': 'Verdicts come from the published rules. Data: ERA5 reanalysis via Open-Meteo, 1950 to 2025. It is reanalysis, not station records. A match with a student call is a learning tally, not a grade.',
});
Object.assign(translations.ar, {
  'cl.title': 'وضع الفصل',
  'cl.intro': 'اختر القضايا، وشارك رابطًا واحدًا، واطبع ورقة العمل وورقة الإجابات. لا حسابات. لا يجمع التطبيق أسماء الطلاب ولا إجاباتهم، ولا يرسلها إلى أي مكان.',
  'cl.objectives': 'أهداف التعلم',
  'cl.obj.hyp': 'تكوين الفرضية: تحويل المثل إلى قاعدة تستطيع البيانات اختبارها.',
  'cl.obj.evid': 'تفسير الأدلة: قراءة النسبة ونسبة الصدفة والفاصل معًا.',
  'cl.obj.unc': 'عدم اليقين الإحصائي: معرفة متى لا تستطيع البيانات أن تحسم.',
  'cl.obj.crit': 'التفكير النقدي: التمييز بين مثل محبوب وادعاء جرى اختباره.',
  'cl.obj.heritage': 'التراث الثقافي: التعامل مع الأمثال بوصفها معرفة حيّة، لا أخطاء تُصحَّح.',
  'cl.obj.climate': 'الثقافة المناخية: معرفة ما تقوله بيانات إعادة التحليل عن الطقس وما لا تقوله.',
  'cl.pick': 'اختر القضايا',
  'cl.all': 'اختر الكل', 'cl.none': 'امسح الاختيار',
  'cl.selected': 'القضايا المختارة: {n} من {total}.',
  'cl.nocase': 'اختر قضية واحدة على الأقل.',
  'cl.link': 'رابط الفصل',
  'cl.linknote': 'يجيب الطلاب قبل ظهور الحكم، وتبقى إجاباتهم في متصفح كل منهم، ولا تصل إلى المعلم.',
  'cl.copy': 'انسخ الرابط', 'cl.copied': 'تم نسخ الرابط', 'cl.open': 'افتح كما يراه الطلاب',
  'cl.sheets': 'أوراق للطباعة',
  'cl.ws': 'ورقة العمل', 'cl.ans': 'ورقة الإجابات',
  'cl.print': 'اطبع أو احفظ بصيغة PDF',
  'cl.paper.ws': 'ورقة عمل الفصل',
  'cl.paper.ans': 'ورقة الإجابات والشرح',
  'cl.name': 'الاسم', 'cl.date': 'التاريخ',
  'cl.before': 'قبل أن تبدأ: بكلماتك، ماذا يجب أن ترى في بيانات الطقس لتعدّ المثل مدعومًا؟',
  'cl.case': 'القضية {i}',
  'cl.tick': 'توقّعك (ضع علامة أمام واحدة)',
  'cl.why': 'لماذا تظن ذلك؟',
  'cl.wsnote': 'قرّر قبل أن ينظر أحد إلى ورقة الإجابات. «غير حاسم» إجابة حقيقية.',
  'cl.verdict': 'الحكم المنشور',
  'cl.numbers': 'الأرقام والقاعدة',
  'cl.learn': 'ماذا تعلّمنا هذه القضية',
  'cl.discuss': 'أسئلة للنقاش',
  'cl.d1': 'ما الذي يُعدّ دليلًا قويًا؟ لو استطعت أن تفحص سنة واحدة فقط من البيانات، فأي سنة تختار، ولماذا؟',
  'cl.d2': 'قد يكون المثل محبوبًا ولا يظهر في البيانات. هل يجعله هذا خاطئًا؟ وما الدور الذي قد يؤديه المثل غير ذلك؟',
  'cl.d3': 'أي قضية تركتها البيانات مفتوحة؟ وما البيانات التي تحتاجها لحسمها؟',
  'cl.ansnote': 'الأحكام مأخوذة من القواعد المنشورة. البيانات: إعادة تحليل ERA5 عبر خدمة Open-Meteo، من ١٩٥٠ إلى ٢٠٢٥. هي إعادة تحليل وليست سجلات محطات. مطابقة إجابة الطالب للحكم حصيلة للتعلم وليست درجة.',
});

const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
const fill = (s, o) => s.replace(/\{(\w+)\}/g, (_, k) => o[k]);

export function classroomParams() { return SEL.length === CHALLENGE_IDS.length ? [] : [['cases', SEL.join(',')]]; }
export function setClassroomFromParams(h) {
  const ids = (h.get('cases') || '').split(',').filter((x) => CHALLENGE_IDS.includes(x));
  SEL = ids.length ? CHALLENGE_IDS.filter((x) => ids.includes(x)) : CHALLENGE_IDS.slice();
}

function classLink() {
  const lg = getLang();
  const base = location.origin + location.pathname + location.search;
  const cases = SEL.length === CHALLENGE_IDS.length ? '' : '&cases=' + SEL.join(',');
  return `${base}#lang=${lg}&screen=challenge${cases}`;
}

function paper(ctx) {
  const ar = getLang() === 'ar';
  const ans = SHEET === 'answers';
  const root = el('article', 'cl-paper');
  root.append(el('h2', 'cl-paper-title', t(ans ? 'cl.paper.ans' : 'cl.paper.ws')));
  if (!ans) {
    const meta = el('p', 'cl-meta'); meta.append(el('span', null, `${t('cl.name')}: ______________________`), el('span', null, `${t('cl.date')}: ____________`)); root.append(meta);
    root.append(el('p', 'cl-note', t('cl.wsnote')));
    root.append(el('p', 'cl-q', t('cl.before')), el('p', 'cl-lines', ''), el('p', 'cl-lines', ''));
  } else root.append(el('p', 'cl-note', t('cl.ansnote')));
  SEL.map((id) => caseFor(ctx, id)).filter(Boolean).forEach((c, i) => {
    const sec = el('section', 'cl-case');
    sec.append(el('h3', 'cl-case-h', fill(t('cl.case'), { i: formatNumber(i + 1) })));
    sec.append(el('p', 'cl-saying', ar ? c.claim.text_ar : c.claim.text_en));
    const what = [c.interp ? (ar ? c.interp.label_ar : c.interp.label_en) : '', c.place ? `${t('ch.place')}: ${placeName(c.place)}` : ''].filter(Boolean).join(' · ');
    if (what) sec.append(el('p', 'cl-what', what));
    if (!ans) {
      sec.append(el('p', 'cl-q', t('cl.tick')));
      const ul = el('ul', 'cl-ticks'); for (const p of PREDS) ul.append(el('li', null, `\u2610 ${t('ch.p.' + p)}`));
      sec.append(ul, el('p', 'cl-q', t('cl.why')), el('p', 'cl-lines', ''), el('p', 'cl-lines', ''));
    } else {
      const vk = c.v.verdict_key;
      sec.append(el('p', 'cl-verdict', `${t('cl.verdict')}: ${t('verdict.' + vk)}`));
      sec.append(el('p', 'cl-q', t('cl.numbers')));
      for (const ln of numberLines(c)) sec.append(el('p', 'cl-line', ln));
      if (t('ch.learn.' + vk) !== 'ch.learn.' + vk) sec.append(el('p', 'cl-q', t('cl.learn')), el('p', 'cl-line', t('ch.learn.' + vk)));
    }
    root.append(sec);
  });
  if (ans) {
    root.append(el('h3', 'cl-case-h', t('cl.discuss')));
    const ol = el('ol', 'cl-disc'); for (const k of ['d1', 'd2', 'd3']) ol.append(el('li', null, t('cl.' + k))); root.append(ol);
  }
  return root;
}

export function renderClassroom(root, ctx) {
  root.textContent = '';
  const head = el('div', 'cl-screen-only');
  head.append(el('h1', 'lab-title', t('cl.title')), el('p', 'lab-intro', t('cl.intro')));
  head.append(el('h2', 'lab-h3', t('cl.objectives')));
  const ob = el('ul', 'lab-list'); for (const k of ['hyp', 'evid', 'unc', 'crit', 'heritage', 'climate']) ob.append(el('li', null, t('cl.obj.' + k))); head.append(ob);

  head.append(el('h2', 'lab-h3', t('cl.pick')));
  const fs = el('fieldset', 'cl-pick'); fs.append(el('legend', 'sr-only', t('cl.pick')));
  const rerender = () => ctx.actions.refreshClassroom();
  const ar = getLang() === 'ar';
  for (const id of CHALLENGE_IDS) {
    const c = caseFor(ctx, id); if (!c) continue;
    const lab = el('label', 'cl-opt'); const cb = el('input'); cb.type = 'checkbox'; cb.checked = SEL.includes(id);
    cb.addEventListener('change', () => { SEL = CHALLENGE_IDS.filter((x) => (x === id ? cb.checked : SEL.includes(x))); window.dispatchEvent(new Event('lab-changed')); rerender(); });
    lab.append(cb, el('span', null, ar ? c.claim.text_ar : c.claim.text_en)); fs.append(lab);
  }
  head.append(fs);
  const bar = el('p', 'ch-actions');
  const all = el('button', 'btn', t('cl.all')); all.type = 'button'; all.addEventListener('click', () => { SEL = CHALLENGE_IDS.slice(); window.dispatchEvent(new Event('lab-changed')); rerender(); });
  const none = el('button', 'btn btn-ghost', t('cl.none')); none.type = 'button'; none.addEventListener('click', () => { SEL = []; window.dispatchEvent(new Event('lab-changed')); rerender(); });
  bar.append(all, none); head.append(bar);
  head.append(el('p', 'lab-small', SEL.length ? fill(t('cl.selected'), { n: formatNumber(SEL.length), total: formatNumber(CHALLENGE_IDS.length) }) : t('cl.nocase')));
  root.append(head);
  if (!SEL.length) return;

  const link = el('div', 'cl-screen-only');
  link.append(el('h2', 'lab-h3', t('cl.link')));
  const inp = el('input', 'cl-link'); inp.type = 'text'; inp.readOnly = true; inp.value = classLink(); inp.setAttribute('aria-label', t('cl.link')); inp.dir = 'ltr';
  const row = el('p', 'ch-actions');
  const cp = el('button', 'btn btn-primary', t('cl.copy')); cp.type = 'button';
  cp.addEventListener('click', async () => { try { await navigator.clipboard.writeText(inp.value); } catch (_) { inp.select(); document.execCommand && document.execCommand('copy'); } cp.textContent = t('cl.copied'); });
  const op = el('a', 'btn', t('cl.open')); op.href = inp.value;
  row.append(cp, op); link.append(inp, row, el('p', 'lab-small', t('cl.linknote')));
  root.append(link);

  const sheets = el('div', 'cl-screen-only');
  sheets.append(el('h2', 'lab-h3', t('cl.sheets')));
  const tabs = el('p', 'ch-actions');
  for (const [k, key] of [['worksheet', 'cl.ws'], ['answers', 'cl.ans']]) {
    const b = el('button', 'btn' + (SHEET === k ? ' btn-primary' : ''), t(key)); b.type = 'button'; b.setAttribute('aria-pressed', String(SHEET === k));
    b.addEventListener('click', () => { SHEET = k; rerender(); }); tabs.append(b);
  }
  const pr = el('button', 'btn', t('cl.print')); pr.type = 'button'; pr.addEventListener('click', () => window.print()); tabs.append(pr);
  sheets.append(tabs); root.append(sheets, paper(ctx));
}
