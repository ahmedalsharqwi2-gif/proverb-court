// i18n.js — bilingual strings (AR/EN) + live language switching.
// Design §4: one translations object keyed {ar, en}; UI re-renders on switch.
//
// Language-purity rules (enforced by tests/i18n_purity.test.js):
//   EN mode: every visible string is pure English (no Arabic characters).
//   AR mode: every visible string is pure Arabic with Eastern Arabic digits
//            (٠١٢٣٤٥٦٧٨٩); no Latin letters in UI strings.
//   Originals and transliterations are shown only inside the collapsed
//   Source <details> element, not in main UI strings.

const translations = {
  ar: {
    'app.tagline': 'هل تصدّق المثل؟ البيانات تحكم',
    'nav.home': 'الرئيسية',
    'nav.lang': 'EN',
    'home.heading': 'دعاوى الأمثال',
    'home.subheading': 'اختر مثلًا، اختر مكانًا، ثم راهن قبل أن ترى الحكم',
    'home.place': 'المكان',
    'home.open': 'افتح الدعوى',
    'home.footer': 'بيانات إعادة التحليل (نموذج المناخ) عبر خدمة Open-Meteo · نماذج إعادة التحليل، لا سجلات محطات · دقة تقريبية ٢٥ كم',
    'claim.back': '⟵ كل الدعاوى',
    'claim.place': 'المكان',
    'claim.claimNo': 'الدعوى',
    'claim.definition': 'التعريف المُختبَر',
    'claim.interpretation': 'التفسير',
    'claim.proxy': 'متغير بديل',
    'claim.proxyNote': 'ملاحظة: ',
    'claim.source': 'المصدر',
    'claim.originalText': 'النص الأصلي',
    'claim.transliteration': 'الكتابة بالحروف اللاتينية',
    'claim.predict.title': 'راهن أولًا — قبل أن ترى الحكم',
    'claim.predict.text': 'هل يثبت المثل عند هذا التعريف وهذا المكان؟',
    'claim.predict.true': 'هتثبت بالتعريف ده',
    'claim.predict.false': 'مش هتثبت بالتعريف ده',
    'claim.predict.note': 'لا يظهر الحكم إلا بعد الرهان. اختيارك يُحفظ لهذه الجلسة فقط.',
    'verdict.title': 'حُكم المحكمة',
    'verdict.hitRate': 'نسبة السنوات المُصيبة',
    'verdict.n': 'عدد السنوات',
    'verdict.chance': 'احتمال الصدفة',
    'verdict.interval': 'فترة ويلسون ٩٥٪',
    'verdict.hitYears': 'سنوات مُصيبة',
    'verdict.intervalCheck': 'مقارنة بالصدفة',
    'verdict.intervalAbove': 'فترة الثقة ٩٥٪ تقع كليًا فوق احتمال الصدفة — الأثر يصعب أن يكون صدفة محضة.',
    'verdict.intervalStraddle': 'فترة الثقة ٩٥٪ تشمل احتمال الصدفة، فالنتيجة غير حاسمة مقارنة بالصدفة المحضة.',
    'verdict.blocks': 'ثلاث فترات، ٢٥ سنة قبطية لكل فترة',
    'verdict.blocksNote': 'فترات الثقة للفترات الثلاث متداخلة، فلا يُستنتج اتجاه عبر الزمن.',
    'verdict.caveat': 'تنبيه: هذه نتيجة نموذج إعادة تحليل (بيانات المناخ)، وليست سجلات محطات؛ شبكة تقريبية ٢٥ كم وقد تختلف عن التجربة المحلية.',
    'verdict.supported': 'مدعوم',
    'verdict.partially_supported': 'مدعوم جزئيًا',
    'verdict.not_supported': 'غير مدعوم وفق هذا التعريف',
    'verdict.not_testable': 'غير قابل للاختبار بهذه البيانات',
    'verdict.inconclusive': 'غير حاسم مقارنة بالصدفة',
    'banner.youPredicted': 'راهنتَ',
    'banner.dataSays': 'والبيانات تقول',
    'banner.true': 'صح (يثبت المثل)',
    'banner.false': 'مش صح (لا يثبت المثل)',
    'banner.partial': 'يثبت جزئيًا',
    'banner.inconclusive': 'النتيجة غير حاسمة إحصائيًا',
    'banner.agree': 'توقعت الصح ✓',
    'banner.disagree': 'البيانات خالفت توقّعك',
    'banner.partialNeutral': 'النتيجة جزئية — لا رابح ولا خاسر في هذا الرهان',
    'stamp.supported': 'مدعوم',
    'stamp.partially_supported': 'جزئي',
    'stamp.not_supported': 'مرفوض',
    'stamp.inconclusive': 'غير حاسم',
    'stamp.not_testable': 'لا يُختبر',
    'stamp.insufficient_data': 'بيانات ناقصة',
    'verdict.insufficient_data': 'بيانات غير كافية',
    'verdict.stat.condRate': 'المعدل عند تحقق الشرط',
    'verdict.stat.baseRate': 'المعدل الأساسي (كل السنوات)',
    'verdict.stat.diffCI': 'فترة ٩٥٪ لفرق المعدلين',
    'verdict.stat.condN': 'سنوات تحقق الشرط',
    'verdict.stat.triggerShare': 'نسبة الأيام الشرقية (سنوات الشرط)',
    'verdict.stat.nonTriggerShare': 'نسبة الأيام الشرقية (باقي السنوات)',
    'verdict.stat.pLamb': 'احتمال نهاية «حمل» بعد بداية «أسد»',
    'verdict.stat.condCount': 'سنوات الشرط المتحققة',
    'units.years': 'سنة',
    'units.of': 'من',
  },
  en: {
    'app.tagline': 'Do you believe the saying? The data rules',
    'nav.home': 'Home',
    'nav.lang': 'ع',
    'home.heading': 'Claim catalog',
    'home.subheading': 'Pick a saying, pick a place, then place your bet before the verdict is revealed',
    'home.place': 'Place',
    'home.open': 'Open the claim',
    'home.footer': 'ERA5 reanalysis via Open-Meteo · reanalysis, not station records · ~25 km grid',
    'claim.back': '⟵ All claims',
    'claim.place': 'Place',
    'claim.claimNo': 'Claim',
    'claim.definition': 'Tested definition',
    'claim.interpretation': 'Interpretation',
    'claim.proxy': 'proxy',
    'claim.proxyNote': 'Note: ',
    'claim.source': 'Source',
    'claim.originalText': 'Original text',
    'claim.transliteration': 'Transliteration',
    'claim.predict.title': 'Place your bet — before you see the verdict',
    'claim.predict.text': 'Under this definition, at this place, does the saying hold?',
    'claim.predict.true': 'Supported under this definition',
    'claim.predict.false': 'Not supported under this definition',
    'claim.predict.note': 'The verdict stays hidden until you bet. Your choice is kept for this session only.',
    'verdict.title': 'The court rules',
    'verdict.hitRate': 'Hit rate',
    'verdict.n': 'Years tested',
    'verdict.chance': 'Chance baseline',
    'verdict.interval': 'Wilson 95% interval',
    'verdict.hitYears': 'hit years',
    'verdict.intervalCheck': 'Versus chance',
    'verdict.intervalAbove': 'The 95% interval lies entirely above the chance baseline — the effect is hard to explain as pure chance.',
    'verdict.intervalStraddle': 'The 95% interval straddles the chance baseline, so the result is inconclusive versus pure chance.',
    'verdict.blocks': 'Three periods, 25 Coptic years each',
    'verdict.blocksNote': 'The three period intervals overlap, so no trend over time is claimed.',
    'verdict.caveat': 'Caveat: this is an ERA5 reanalysis result (via Open-Meteo), not station records; ~25 km grid, and it may differ from lived local experience.',
    'verdict.supported': 'Supported',
    'verdict.partially_supported': 'Partially supported',
    'verdict.not_supported': 'Not supported under this definition',
    'verdict.not_testable': 'Not testable with this data',
    'verdict.inconclusive': 'Inconclusive versus chance',
    'banner.youPredicted': 'You predicted',
    'banner.dataSays': 'the data says',
    'banner.true': 'True (the saying holds)',
    'banner.false': 'False (the saying does not hold)',
    'banner.partial': 'it partially holds',
    'banner.inconclusive': 'inconclusive versus chance',
    'banner.agree': 'You called it ✓',
    'banner.disagree': 'The data went against your call',
    'banner.partialNeutral': 'A partial result — no winner in this bet',
    'stamp.supported': 'UPHELD',
    'stamp.partially_supported': 'PARTIAL',
    'stamp.not_supported': 'STRUCK',
    'stamp.inconclusive': 'UNDECIDED',
    'stamp.not_testable': 'NO TRIAL',
    'stamp.insufficient_data': 'NO DATA',
    'verdict.insufficient_data': 'Insufficient data',
    'verdict.stat.condRate': 'Rate in condition years',
    'verdict.stat.baseRate': 'Base rate (all years)',
    'verdict.stat.diffCI': '95% CI of the difference',
    'verdict.stat.condN': 'Condition years',
    'verdict.stat.triggerShare': 'Easterly share (easterly-Candlemas years)',
    'verdict.stat.nonTriggerShare': 'Easterly share (other years)',
    'verdict.stat.pLamb': 'P(lamb ending | lion start)',
    'verdict.stat.condCount': 'Years meeting the condition',
    'units.years': 'years',
    'units.of': 'of',
  }
};

const PLACES = {
  cairo:       { ar: 'القاهرة',     en: 'Cairo' },
  alexandria:  { ar: 'الإسكندرية',  en: 'Alexandria' },
  aswan:       { ar: 'أسوان',       en: 'Aswan' },
  winchester:  { ar: 'وينشستر',     en: 'Winchester' },
  london:      { ar: 'لندن',        en: 'London' }
};

let currentLang = localStorage.getItem('pc-lang') || 'en';
const listeners = new Set();

export function t(key) {
  return (translations[currentLang] && translations[currentLang][key]) ||
         (translations.en[key]) || key;
}

export function getLang() { return currentLang; }

export function placeName(placeId) {
  const p = PLACES[placeId];
  return p ? p[currentLang] : placeId;
}

export function placeIds() { return Object.keys(PLACES); }

export function isRTL() { return currentLang === 'ar'; }

export function onLangChange(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function setLang(lang) {
  if (!translations[lang] || lang === currentLang) return;
  currentLang = lang;
  localStorage.setItem('pc-lang', lang);
  document.documentElement.lang = lang;
  document.documentElement.dir = (lang === 'ar') ? 'rtl' : 'ltr';
  for (const fn of listeners) fn(lang);
}

export function applyDocumentLang() {
  document.documentElement.lang = currentLang;
  document.documentElement.dir = (currentLang === 'ar') ? 'rtl' : 'ltr';
}

// ── Number formatting (language-purity requirement) ───────────────────────────
// AR mode: Eastern Arabic-Indic digits (٠١٢٣٤٥٦٧٨٩).
// EN mode: standard ASCII digits.

const EASTERN = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];

function toEastern(str) {
  return String(str).replace(/[0-9]/g, d => EASTERN[d]);
}

/**
 * Format an integer or float for display.
 *   formatNumber(53)      → "53"  (EN) / "٥٣"  (AR)
 *   formatNumber(0.707)   → "0.707" (EN) / "٠.٧٠٧" (AR)
 */
export function formatNumber(n) {
  const s = String(n);
  return currentLang === 'ar' ? toEastern(s) : s;
}

/**
 * Format a 0–1 rate as a percentage string.
 *   formatPct(0.707, 0)   → "71%" (EN) / "٧١٪" (AR)
 *   formatPct(0.0833, 1)  → "8.3%" (EN) / "٨.٣٪" (AR)
 * @param {number} x       0–1 value
 * @param {number} digits  decimal places (default 1)
 */
export function formatPct(x, digits = 1) {
  const raw = (x * 100).toFixed(digits).replace(/\.0$/, '');
  if (currentLang === 'ar') {
    return toEastern(raw) + '٪';
  }
  return raw + '%';
}
