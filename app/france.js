// france.js — "France" screen: two sayings tested on Paris (FR-01, FR-03).
// All numbers come from app/fr_results.json, written by scripts/gen_fr_results.mjs from engine/fr.js.
// The French wording is shown as attested text (lang="fr"); the app adds no folklore of its own.

import { t, getLang, formatNumber, formatPct, translations } from './i18n.js';

Object.assign(translations.en, {
  'nav.france': 'France',
  'nav.atlas': 'Atlas',
  'fr.title': 'France: two sayings tested on Paris',
  'fr.intro': 'Two French sayings, tested on one place, Paris. Each definition was frozen and recorded before any Paris number was computed. Each card shows the definition, the sample, the baseline, the interval and the verdict.',
  'fr.scope': 'One place only. This says nothing about other regions of France or about other countries.',
  'fr.noBet': 'These two cases have no bet step; their verdicts are shown directly.',
  'fr.verdictLabel': 'Verdict',
  'fr.def': 'Definition',
  'fr.rule': 'Verdict rule',
  'fr.numbers': 'The numbers',
  'fr.means': 'What this means',
  'fr.limits': 'Limits',
  'fr.frozen': 'Definition {v} frozen before results: commit {c}, {at}.',
  'fr.inconclusive': 'Inconclusive means the data cannot settle the saying. It does not mean the saying is false.',
  'fr.01.name': 'Christmas and Easter',
  'fr.01.meaning': 'Warm Christmas, cold Easter.',
  'fr.01.source': 'Test follows Météo-France, "Noël au balcon, Pâques au tison : un dicton fiable ?", 26 December 2023.',
  'fr.01.def': 'A Christmas Day at least 1.5 degrees Celsius warmer than its 1991-2020 normal is a trigger year. Easter Sunday (Western calendar, as used in France) at least 1.5 degrees colder than its normal is a cold Easter. We compare the share of cold Easters after trigger years with the share of cold Easters in all years.',
  'fr.01.rule': 'Supported only if the lower end of the 95% interval on the difference is above +15 points. Not supported only if the upper end is below 0. Otherwise inconclusive.',
  'fr.01.n1': 'Years tested', 'fr.01.n2': 'Trigger years (warm Christmas)', 'fr.01.n3': 'Cold Easter after a trigger year',
  'fr.01.n4': 'Cold Easter in all years (baseline)', 'fr.01.n5': 'Difference', 'fr.01.n6': '95% interval on the difference',
  'fr.01.n7': 'Both conditions in the same year',
  'fr.01.share': '{k} of {n} ({p})',
  'fr.01.pts': '{d} points', 'fr.01.range': '{lo} to {hi} points',
  'fr.01.meansText': 'After a warm Christmas, {a} of {b} Easters were cold, against {c} of {d} in all years. The gap is small and the interval is wide, from {lo} to {hi} points, and it includes zero. {inc}',
  'fr.01.limits': 'The 1.5 degree threshold is Météo-France\'s, not part of the saying. Single-day normals are noisy. The 1991-2020 normals include years that are also tested, so the baseline is not independent of the data it judges. Data is a ~25 km reanalysis grid cell, not a Paris station.',
  'fr.03.name': 'Saint-Médard',
  'fr.03.meaning': 'Rain on 8 June is followed by forty days of rain.',
  'fr.03.source': 'Wording from Pierre-Marie Quitard, Dictionnaire étymologique, historique et anecdotique des proverbes, Paris, 1842, entry "Médard".',
  'fr.03.def': 'A year is a trigger year if 8 June has at least 1 mm of rain. The outcome is the number of days with at least 1 mm of rain from 9 June to 18 July, 40 days. We compare trigger years with the other years, two separate groups.',
  'fr.03.rule': 'Supported only if the lower end of the 95% interval on the difference is above +1 rainy day and trigger years average at least 1.25 times the other years. Not supported only if the upper end is below 0. Otherwise inconclusive.',
  'fr.03.n1': 'Years tested', 'fr.03.n2': 'Trigger years (rain on 8 June)', 'fr.03.n3': 'Other years',
  'fr.03.n4': 'Rainy days in the 40-day window, trigger years (average)', 'fr.03.n5': 'Rainy days in the window, other years (average, baseline)',
  'fr.03.n6': 'Difference', 'fr.03.n7': '95% interval on the difference', 'fr.03.n8': 'Ratio of the averages',
  'fr.03.days': '{d} rainy days', 'fr.03.range': '{lo} to {hi} rainy days',
  'fr.03.meansText': 'After a rainy 8 June, the next 40 days had {a} rainy days on average, against {b} in other years. The difference is {d} days with an interval from {lo} to {hi}, which includes zero. {inc}',
  'fr.03.limits': 'One rainy day is a weak trigger. The 1 mm threshold is ours. Before the 1582 calendar reform the feast fell nearer midsummer. Data is a ~25 km reanalysis grid cell, not a Paris station. The saying is also recorded with a Saint Barnabas clause, which is not part of this test.',
  'fr.data': 'Data: ERA5 reanalysis via Open-Meteo, Paris grid cell, 1950-2025, file sha256 {h}. Reanalysis, not station records.',
  'fr.defs': 'Frozen definitions',
});
Object.assign(translations.ar, {
  'nav.france': 'فرنسا',
  'nav.atlas': 'الأطلس',
  'fr.title': 'فرنسا: مثلان فرنسيان اختُبرا على باريس',
  'fr.intro': 'مثلان فرنسيان اختُبرا في مكان واحد هو باريس. جُمِّد كل تعريف وسُجِّل قبل حساب أي رقم لباريس. تعرض كل بطاقة التعريف والعيّنة والمقارنة المرجعية والفاصل والحكم.',
  'fr.scope': 'مكان واحد فقط. لا يقول هذا شيئًا عن مناطق أخرى من فرنسا ولا عن بلدان أخرى.',
  'fr.noBet': 'لا توجد هنا خطوة رهان؛ يظهر الحكمان مباشرة.',
  'fr.verdictLabel': 'الحكم',
  'fr.def': 'التعريف',
  'fr.rule': 'القاعدة المنشورة للحكم',
  'fr.numbers': 'الأرقام',
  'fr.means': 'ماذا يعني هذا',
  'fr.limits': 'حدود هذه النتيجة',
  'fr.frozen': 'التعريف {v} مُجمَّد قبل النتائج: الإيداع {c}، {at}.',
  'fr.inconclusive': 'غير حاسم يعني أن البيانات لا تحسم المثل. ولا يعني أن المثل خاطئ.',
  'fr.01.name': 'الميلاد والفصح',
  'fr.01.meaning': 'عيد الميلاد دافئ، وعيد الفصح بارد.',
  'fr.01.source': 'الاختبار يتبع هيئة الأرصاد الفرنسية (ميتيو فرانس)، مقال «عيد الميلاد على الشرفة، وعيد الفصح قرب الجمر: هل هو مثل موثوق؟»، ٢٦ ديسمبر ٢٠٢٣.',
  'fr.01.def': 'إذا كان يوم عيد الميلاد أدفأ من معدله الطبيعي للفترة من ١٩٩١ إلى ٢٠٢٠ بـ١٫٥ درجة مئوية على الأقل، فالسنة مُحفِّزة. وإذا كان أحد الفصح (بحسب التقويم الغربي المعمول به في فرنسا) أبرد من معدله بـ١٫٥ درجة على الأقل، فهو فصح بارد. نقارن نسبة سنوات الفصح البارد بعد السنوات المُحفِّزة بنسبتها في كل السنوات.',
  'fr.01.rule': 'مدعوم فقط إذا كان الطرف الأدنى لفاصل الثقة ٩٥٪ للفرق أعلى من ١٥ نقطة مئوية. وغير مدعوم فقط إذا كان الطرف الأعلى أقل من الصفر. وفيما عدا ذلك غير حاسم.',
  'fr.01.n1': 'السنوات المختبرة', 'fr.01.n2': 'السنوات المُحفِّزة (عيد الميلاد دافئ)', 'fr.01.n3': 'فصح بارد بعد سنة مُحفِّزة',
  'fr.01.n4': 'فصح بارد في كل السنوات (المقارنة المرجعية)', 'fr.01.n5': 'الفرق', 'fr.01.n6': 'فاصل الثقة ٩٥٪ للفرق',
  'fr.01.n7': 'تحقق الشرطان في السنة نفسها',
  'fr.01.share': '{k} من {n} ({p})',
  'fr.01.pts': '{d} نقطة مئوية', 'fr.01.range': 'من {lo} إلى {hi} نقطة مئوية',
  'fr.01.meansText': 'حين كان عيد الميلاد دافئًا، كان الفصح باردًا في {a} من {b} سنة، مقابل {c} من {d} في كل السنوات. الفجوة صغيرة وفاصل الثقة واسع، من {lo} إلى {hi} نقطة مئوية، ويشمل الصفر. {inc}',
  'fr.01.limits': 'عتبة ١٫٥ درجة وضعتها هيئة الأرصاد الفرنسية وليست جزءًا من المثل. والمعدلات اليومية المفردة متذبذبة. ومعدلات الفترة من ١٩٩١ إلى ٢٠٢٠ تضم سنوات تُختبر أيضًا، فالمقارنة المرجعية ليست مستقلة عن البيانات التي تحكم عليها. والبيانات خلية شبكية بنحو ٢٥ كم من إعادة التحليل، وليست محطة في باريس.',
  'fr.03.name': 'سان ميدار',
  'fr.03.meaning': 'المطر في ٨ يونيو يتبعه أربعون يومًا من المطر.',
  'fr.03.source': 'الصياغة من بيير ماري كيتار، «القاموس الاشتقاقي والتاريخي والطريف للأمثال»، باريس، ١٨٤٢، مادة «ميدار».',
  'fr.03.def': 'السنة مُحفِّزة إذا هطل في ٨ يونيو ملّيمتر واحد من المطر على الأقل. والنتيجة هي عدد الأيام التي هطل فيها ملّيمتر على الأقل من ٩ يونيو إلى ١٨ يوليو، أي ٤٠ يومًا. نقارن السنوات المُحفِّزة بباقي السنوات، وهما مجموعتان منفصلتان.',
  'fr.03.rule': 'مدعوم فقط إذا كان الطرف الأدنى لفاصل الثقة ٩٥٪ للفرق أعلى من يوم ماطر واحد، وكان متوسط السنوات المُحفِّزة لا يقل عن ١٫٢٥ ضعف متوسط باقي السنوات. وغير مدعوم فقط إذا كان الطرف الأعلى أقل من الصفر. وفيما عدا ذلك غير حاسم.',
  'fr.03.n1': 'السنوات المختبرة', 'fr.03.n2': 'السنوات المُحفِّزة (مطر في ٨ يونيو)', 'fr.03.n3': 'باقي السنوات',
  'fr.03.n4': 'الأيام الماطرة في نافذة الأربعين يومًا، السنوات المُحفِّزة (المتوسط)', 'fr.03.n5': 'الأيام الماطرة في النافذة، باقي السنوات (المتوسط، المقارنة المرجعية)',
  'fr.03.n6': 'الفرق', 'fr.03.n7': 'فاصل الثقة ٩٥٪ للفرق', 'fr.03.n8': 'نسبة المتوسطين',
  'fr.03.days': '{d} يوم ماطر', 'fr.03.range': 'من {lo} إلى {hi} يوم ماطر',
  'fr.03.meansText': 'بعد مطر في ٨ يونيو، كان في الأيام الأربعين التالية {a} يوم ماطر في المتوسط، مقابل {b} في باقي السنوات. الفرق {d} يوم، وفاصل الثقة له من {lo} إلى {hi}، ويشمل الصفر. {inc}',
  'fr.03.limits': 'يوم ماطر واحد مُحفِّز ضعيف. وعتبة ملّيمتر واحد من وضعنا. وقبل إصلاح التقويم عام ١٥٨٢ كان يوم القديس أقرب إلى منتصف الصيف. والبيانات خلية شبكية بنحو ٢٥ كم من إعادة التحليل، وليست محطة في باريس. ويُروى المثل أيضًا بجملة عن القديس برنابا، وهي خارج هذا الاختبار.',
  'fr.data': 'البيانات: إعادة التحليل ERA5 عبر Open-Meteo، خلية باريس، من ١٩٥٠ إلى ٢٠٢٥، بصمة الملف {h}. إعادة تحليل وليست سجلات محطات.',
  'fr.defs': 'التعريفات المُجمَّدة',
});

const SAYING = { '01': 'Noël au balcon, Pâques au tison', '03': 'S\'il pleut le jour de saint Médard, Il pleut quarante jours plus tard.' };
let FR = null;
export function setFrData(d) { FR = d; }

const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const fill = (s, o) => s.replace(/\{(\w+)\}/g, (_, k) => (k in o ? o[k] : `{${k}}`));
const num = (x, d = 1) => formatNumber(Math.abs(x).toFixed(d).replace(/\.0$/, ''));
const signed = (x, d = 1) => `\u2066${x > 0 ? '+' : (x < 0 ? '−' : '')}${num(x, d)}\u2069`;  // LTR isolate: the sign stays on the correct side in RTL text
const DEF_URL = 'https://github.com/ahmedalsharqwi2-gif/proverb-court/blob/main/claims/definitions/';

function card(id, rows, meansArgs, defFile) {
  const d = id === '01' ? FR.fr01 : FR.fr03;
  const sec = el('section', 'fr-card'); sec.setAttribute('aria-labelledby', `fr-h-${id}`);
  const h = el('h2', 'lab-h', t(`fr.${id}.name`)); h.id = `fr-h-${id}`; sec.append(h);
  const q = el('p', 'fr-saying', SAYING[id]); q.lang = 'fr'; q.dir = 'ltr'; sec.append(q);
  sec.append(el('p', null, t(`fr.${id}.meaning`)), el('p', 'lab-small', t(`fr.${id}.source`)));
  const v = el('p', 'fr-verdict'); v.append(el('span', 'lab-small', t('fr.verdictLabel') + ': '), el('strong', 'verdict-pill v-' + d.verdictKey, t('stamp.' + d.verdictKey))); sec.append(v);
  sec.append(el('h3', 'fr-sub', t('fr.def')), el('p', null, t(`fr.${id}.def`)));
  sec.append(el('h3', 'fr-sub', t('fr.rule')), el('p', null, t(`fr.${id}.rule`)));
  sec.append(el('h3', 'fr-sub', t('fr.numbers')));
  const dl = el('dl', 'city-stats fr-stats');
  for (const [k, val] of rows) dl.append(el('dt', null, t(k)), el('dd', null, val));
  sec.append(dl);
  sec.append(el('h3', 'fr-sub', t('fr.means')), el('p', null, fill(t(`fr.${id}.meansText`), Object.assign({ inc: t('fr.inconclusive') }, meansArgs))));
  sec.append(el('h3', 'fr-sub', t('fr.limits')), el('p', null, t(`fr.${id}.limits`)));
  const fz = el('p', 'lab-small'); fz.append(fill(t('fr.frozen'), { v: d.definition.split(' ')[1], c: d.freeze.commit.slice(0, 7), at: formatNumber(d.freeze.at.slice(0, 16).replace('T', ' ')) + ' (' + d.freeze.at.slice(19) + ')' }) + ' ');
  const a = el('a', null, t('fr.defs')); a.href = DEF_URL + defFile; a.rel = 'noopener'; fz.append(a); sec.append(fz);
  return sec;
}

export function renderFrance(root) {
  root.textContent = '';
  if (!FR) return;
  root.append(el('h1', 'lab-title', t('fr.title')), el('p', null, t('fr.intro')), el('p', 'lab-small', t('fr.scope')), el('p', 'lab-small', t('fr.noBet')));
  const a = FR.fr01, b = FR.fr03;
  const pct0 = (x) => formatPct(x, 0);
  root.append(card('01', [
    ['fr.01.n1', formatNumber(a.candidateYears)],
    ['fr.01.n2', formatNumber(a.triggerYears)],
    ['fr.01.n3', fill(t('fr.01.share'), { k: formatNumber(a.triggerCold), n: formatNumber(a.triggerYears), p: pct0(a.triggerShare) })],
    ['fr.01.n4', fill(t('fr.01.share'), { k: formatNumber(a.allCold), n: formatNumber(a.candidateYears), p: pct0(a.baselineShare) })],
    ['fr.01.n5', fill(t('fr.01.pts'), { d: signed(a.diff * 100) })],
    ['fr.01.n6', fill(t('fr.01.range'), { lo: signed(a.diffLower * 100), hi: signed(a.diffUpper * 100) })],
    ['fr.01.n7', formatNumber(a.joint)],
  ], { a: formatNumber(a.triggerCold), b: formatNumber(a.triggerYears), c: formatNumber(a.allCold), d: formatNumber(a.candidateYears), lo: signed(a.diffLower * 100), hi: signed(a.diffUpper * 100) }, 'FR-01-v1.0.md'));
  root.append(card('03', [
    ['fr.03.n1', formatNumber(b.years)],
    ['fr.03.n2', formatNumber(b.triggerYears)],
    ['fr.03.n3', formatNumber(b.nonTriggerYears)],
    ['fr.03.n4', fill(t('fr.03.days'), { d: num(b.triggerMean) })],
    ['fr.03.n5', fill(t('fr.03.days'), { d: num(b.otherMean) })],
    ['fr.03.n6', fill(t('fr.03.days'), { d: signed(b.diff) })],
    ['fr.03.n7', fill(t('fr.03.range'), { lo: signed(b.diffLower), hi: signed(b.diffUpper) })],
    ['fr.03.n8', num(b.ratio, 2)],
  ], { a: num(b.triggerMean), b: num(b.otherMean), d: signed(b.diff), lo: signed(b.diffLower), hi: signed(b.diffUpper) }, 'FR-03-v1.1.md'));
  root.append(el('p', 'lab-small', fill(t('fr.data'), { h: FR.dataset.sha256.slice(0, 12) })));
}
