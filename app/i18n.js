import { LOCATIONS } from '../engine/locations.js';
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
    'nav.lang': 'الإنجليزية',
    'home.heading': 'دعاوى الأمثال',
    'home.subheading': 'اختر مثلًا، اختر مكانًا، ثم راهن قبل أن ترى الحكم',
    'home.place': 'المكان',
    'home.open': 'افتح الدعوى',
    'home.footer': 'بيانات الطقس: إعادة التحليل ERA5 (المركز الأوروبي للتنبؤات الجوية متوسطة المدى / خدمة كوبرنيكوس لتغيّر المناخ)، عبر واجهة Open-Meteo للطقس التاريخي · نماذج إعادة التحليل، لا سجلات محطات · دقة تقريبية ٢٥ كم · الترخيص CC BY 4.0 · يحتوي على معلومات معدّلة من خدمة كوبرنيكوس لتغيّر المناخ ٢٠٢٦. لا تتحمل المفوضية الأوروبية ولا المركز الأوروبي للتنبؤات الجوية متوسطة المدى مسؤولية أي استخدام لهذه المعلومات.',
    'compare.title': 'نفس المثل، على أرض أخرى',
    'compare.yourCall': 'رهانك:',
    'compare.callHolds': 'إنه مدعوم',
    'compare.callFails': 'إنه غير مدعوم',
    'compare.sealed': 'مختوم',
    'compare.nodata': 'لا بيانات',
    'compare.nodataLine': 'لا يوجد حكم لهذه المدينة، وغياب الحكم نتيجة في حد ذاته.',
    'compare.years': 'سنة',
    'explorer.title': 'ملف الأدلة',
    'explorer.exhibitA': 'مستند أ · كل سنة',
    'explorer.exhibitB': 'مستند ب · النسبة',
    'explorer.exhibitC': 'مستند ج · ثلاث فترات',
    'explorer.hit': 'مُصيب',
    'explorer.miss': 'غير مُصيب',
    'explorer.chance': 'الصدفة',
    'explorer.noDiff': 'لا فرق',
    'explorer.noBlocks': 'تقسيم الفترات ليس جزءًا من تصميم اختبار هذا المثل.',
    'explorer.noYearly': 'تفاصيل كل سنة غير متاحة لهذا المثل.',
    'explorer.erasNoOverlap': 'فواصل الثقة للفترات الثلاث ليست متداخلة جميعًا.',
    'share.title': 'شارك الحكم',
    'share.download': 'نزّل البطاقة',
    'claim.back': '⟵ كل الدعاوى',
    'claim.place': 'المكان',
    'claim.claimNo': 'الدعوى',
    'claim.definition': 'التعريف المُختبَر',
    'claim.interpretation': 'التفسير',
    'claim.proxy': 'متغير بديل',
    'claim.proxyNote': 'ملاحظة: ',
    'claim.source': 'المصدر',
    'claim.sourceHint': 'اضغط لعرض النص الأصلي والترجمة الصوتية',
    'claim.originalText': 'النص الأصلي',
    'claim.transliteration': 'الكتابة بالحروف اللاتينية',
    'claim.predict.title': 'راهن أولًا — قبل أن ترى الحكم',
    'claim.predict.text': 'هل يثبت المثل عند هذا التعريف وهذا المكان؟',
    'claim.predict.true': 'أراهن أنه يثبت',
    'claim.predict.false': 'أراهن أنه لا يثبت',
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
    'verdict.supported': 'مدعوم',    'verdict.partially_supported': 'مدعوم جزئيًا',
    'verdict.not_supported': 'غير مدعوم',
    'verdict.not_testable': 'لا يُختبر',
    'verdict.inconclusive': 'غير حاسم',
    'banner.youPredicted': 'راهنتَ',
    'banner.dataSays': 'والبيانات تقول',
    'banner.true': 'أنه يثبت',
    'banner.false': 'أنه لا يثبت',
    'banner.partial': 'يثبت جزئيًا',
    'banner.inconclusive': 'النتيجة غير حاسمة إحصائيًا',
    'banner.calledIt': 'توقّعك صح',
    'banner.agree': 'المحكمة أيّدت توقعك ✓',
    'banner.disagree': 'المحكمة خالفت توقعك',
    'banner.partialNeutral': 'لا حكم حاسم — لا رابح في هذا الرهان',
    'stamp.supported': 'مدعوم',
    'stamp.partially_supported': 'مدعوم جزئيًا',
    'stamp.not_supported': 'غير مدعوم',
    'stamp.inconclusive': 'غير حاسم',
    'stamp.not_testable': 'لا يُختبر',
    'stamp.app': 'محكمة الأمثال',
    'stamp.insufficient_data': 'بيانات ناقصة',
    'verdict.ex.rankPass': 'احتل المركز الأول في {rate} من {n} سنة [{lo}–{hi}] — يتجاوز حاجز القرار المعلن ٥٠٪، بمقدار {lift}× فوق معدل الصدفة {chance}.',
    'verdict.ex.rankFailAbove': 'احتل المركز الأول في {rate} فقط من {n} سنة [{lo}–{hi}] — فوق معدل الصدفة {chance}، لكن دون حاجز القرار ٥٠٪ المعلن لادعاء الأغلبية؛ إذ يتفوق عليه شهر آخر في معظم السنوات.',
    'verdict.ex.rankFailBelow': 'احتل المركز الأول في {rate} فقط من {n} سنة [{lo}–{hi}] — حتى دون معدل الصدفة {chance}؛ فيسقط المثل تمامًا.',
    'verdict.ex.propPass': 'يتحقق في {rate} من {n} سنة [{lo}–{hi}] — أعلى بكثير من معدل الصدفة {chance}.',
    'verdict.ex.propFail': 'يتحقق في {rate} فقط من {n} سنة [{lo}–{hi}] — المجال لا يتجاوز معدل الصدفة {chance}.',
    'verdict.ex.condPass': 'عند تحقق الشرط ({condN} سنة) يرتفع المعدل إلى {condRate} مقابل معدل أساس {base}؛ ومجال الفرق [{lo}–{hi}] يستبعد الصفر.',
    'verdict.ex.condFail': 'عند تحقق الشرط ({condN} سنة) المعدل {condRate} مقابل معدل أساس {base}؛ ومجال الفرق [{lo}–{hi}] يستبعد الصفر — تحته.',
    'verdict.ex.condInc': 'عند تحقق الشرط ({condN} سنة) المعدل {condRate} مقابل معدل أساس {base}؛ ومجال الفرق [{lo}–{hi}] يشمل الصفر، فلا تستطيع البيانات حسم هذا المثل.',
    'verdict.ex.sharePass': 'في {condN} سنة محققة للشرط بلغ المتوسط {tShare} مقابل {nShare} في باقي السنوات؛ ومجال الفرق [{lo}–{hi}] يستبعد الصفر.',
    'verdict.ex.shareFail': 'في {condN} سنة محققة للشرط بلغ المتوسط {tShare} مقابل {nShare} في باقي السنوات؛ ومجال الفرق [{lo}–{hi}] يستبعد الصفر — تحته.',
    'verdict.ex.shareInc': 'في {condN} سنة محققة للشرط بلغ المتوسط {tShare} مقابل {nShare} في باقي السنوات؛ ومجال الفرق [{lo}–{hi}] يشمل الصفر، فلا تستطيع البيانات حسم هذا المثل.',
    'verdict.ex.tercPass': 'بعد بداية كالأسد ({lionN} سنة)، كانت النهاية كالحمل في {hits} منها ({rate} [{lo}–{hi}]) — المجال يتجاوز معدل الثلث.',
    'verdict.ex.tercFail': 'بعد بداية كالأسد ({lionN} سنة)، كانت النهاية كالحمل في {hits} فقط منها ({rate} [{lo}–{hi}]) — المجال دون الثلث.',
    'verdict.ex.tercInc': 'بعد بداية كالأسد ({lionN} سنة)، كانت النهاية كالحمل في {hits} منها ({rate} [{lo}–{hi}]) — المجال يتقاطع مع الثلث، فالصدفة غير مستبعدة.',
    'verdict.ex.ivl': 'مجال الثقة ٩٥٪',
    'verdict.ex.observed': 'المرصود',
    'verdict.ex.chanceMark': 'الصدفة',
    'verdict.ex.zeroMark': 'لا أثر',
    'home.evidence': '٧٦ عامًا من الطقس اليومي · ١٣ مكانًا · كل حكم يعرض حظوظه',
    'home.statYearsNum': '٧٦',
    'home.statYears': 'عامًا من الطقس اليومي',
    'home.statSayingsNum': '٩',
    'home.statSayings': 'أمثال أمام المحكمة',
    'home.statRulingsNum': '٥',
    'home.statRulings': 'أحكام ممكنة',
    'home.howTitle': 'كيف تصدر الأحكام؟',
    'home.howText': 'كل مثل يتحوّل إلى تعريف قابل للاختبار، ثم تُقارن نتيجته بمعدل الصدفة وبفاصل ثقة ٩٥٪ على بيانات إعادة التحليل المناخية من ١٩٥٠ إلى ٢٠٢٥. الحكم إما مدعوم، أو مدعوم جزئيًا، أو غير مدعوم، أو غير حاسم. أما المثل الذي لا تتوافر له بيانات صالحة للاستخدام فيُصنَّف: لا يُختبر.',
    'home.howCta': 'اقرأ المنهجية',
    'why.title': 'لماذا يهم هذا؟',
    'why.lead': 'يستطيع معلّم أو صحفي أن يختبر مثلًا شعبيًا على بيانات إعادة تحليل مناخية عمرها ٧٦ عامًا، وأن يرى نسبة الإصابة مع فاصل ثقة ٩٥٪، ثم يقرر: هل يُدرِّسه، أم يقتبسه، أم يتخلّى عنه؟',
    'why.example': 'مثال من الأحكام المخزَّنة: «{saying}»، تعريف «{interp}»، في {place}، من السنة القبطية {from} إلى {to}: أصاب في {hits} من {n} سنة ({rate}، فاصل ٩٥٪ من {lo} إلى {hi}). الحكم: {verdict}.',
    'why.caveat': 'البيانات من إعادة تحليل ERA5 وليست سجل محطة. والمعيار المعلن (عتبة ٥٠٪ وضعف الصدفة) معيارنا نحن، لا شرطًا رياضيًا للمثل.',
    'tour.cta': 'خذ جولة مدتها ٦٠ ثانية',
    'tour.dismiss': 'إخفاء الجولة',
    'tour.title': 'جولة من أربع خطوات',
    'tour.s1.title': 'اختر مثلًا ومكانًا',
    'tour.s1.text': 'اختر مكانًا من الأزرار أدناه، ثم افتح دعوى. تستخدم الجولة طوبة في القاهرة، وهي دعوى غير مثال الأعلى، فيبقى رهانك بلا تلميح.',
    'tour.s1.go': 'انتقل إلى اختيار المكان',
    'tour.s2.title': 'راهن قبل الحكم',
    'tour.s2.text': 'يبقى الحكم مخفيًا حتى تضع رهانك.',
    'tour.s2.go': 'افتح طوبة في القاهرة',
    'tour.s3.title': 'اقرأ الأدلة والفاصل',
    'tour.s3.text': 'بعد الرهان تظهر نسبة الإصابة، وفاصل ويلسون ٩٥٪، ونسبة الصدفة، ثم ملف الأدلة، في الصفحة نفسها.',
    'tour.s4.title': 'جرّب المختبر أو الفصل الدراسي',
    'tour.s4.text': 'اختبر فرضيتك في مختبر العلوم، أو شغّل الفصل الدراسي.',
    'tour.s4.lab': 'افتح مختبر العلوم',
    'tour.s4.classroom': 'افتح الفصل الدراسي',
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
    'explore.title': 'ملعب استكشافي',
    'explore.badge': 'استكشافي',
    'explore.note': 'حرّك العتبات وشاهد الإحصاءات الخام تتغيّر لحظيًا، بالمحرك نفسه والبيانات نفسها. هذا لا يغيّر الحكم المنشور أعلاه أبدًا.',
    'explore.reset': 'ارجع للقيم المنشورة',
    'explore.computing': '…بيحسب',
    'explore.error': 'تعذّر الحساب الآن',
    'explore.noResult': 'لا نتيجة عند هذه القيم',
    'explore.param.thresholdGust': 'عتبة العاصفة',
    'explore.param.thresholdRain': 'عتبة المطر',
    'explore.param.window': 'طول النافذة',
    'explore.param.minWet': 'أقل أيام ممطرة',
    'explore.param.minShare': 'النسبة المطلوبة',
    'explore.param.earlyDays': 'أيام أول مارس',
    'explore.param.lateDays': 'أيام آخر مارس',
    'explore.unit.kmh': 'كم/س',
    'explore.unit.mm': 'مم',
    'explore.unit.days': 'يوم',
    'explore.unit.pct': '٪',
    'explore.result.rate': 'نسبة الإصابة',
    'explore.result.interval': 'مجال ويلسون ٩٥٪',
    'explore.result.n': 'عدد السنوات',
    'explore.result.cond': 'عند تحقق الشرط',
    'explore.result.base': 'كل السنوات',
    'explore.result.condN': 'سنوات الشرط',
  },
  en: {
    'app.tagline': 'Do you believe the saying? The data rules',
    'nav.home': 'Home',
    'nav.lang': 'Arabic',
    'home.heading': 'Claim catalog',
    'home.subheading': 'Pick a saying, pick a place, then place your bet before the verdict is revealed',
    'home.place': 'Place',
    'home.open': 'Open the claim',
    'home.footer': 'Weather data: ERA5 reanalysis (ECMWF/Copernicus Climate Change Service), accessed via the Open-Meteo Historical Weather API. · reanalysis, not station records · ~25 km grid · license CC BY 4.0 · Contains modified Copernicus Climate Change Service information 2026. Neither the European Commission nor ECMWF is responsible for any use that may be made of the Copernicus information or data it contains.',
    'compare.title': 'Same saying, other ground',
    'compare.yourCall': 'Your call:',
    'compare.callHolds': 'it holds',
    'compare.callFails': "it doesn't hold",
    'compare.sealed': 'Sealed',
    'compare.nodata': 'No data',
    'compare.nodataLine': 'No verdict for this city — an absent city is itself a finding.',
    'compare.years': 'years',
    'explorer.title': 'The evidence file',
    'explorer.exhibitA': 'Exhibit A · Every year',
    'explorer.exhibitB': 'Exhibit B · The rate',
    'explorer.exhibitC': 'Exhibit C · Three eras',
    'explorer.hit': 'Hit',
    'explorer.miss': 'Miss',
    'explorer.chance': 'chance',
    'explorer.noDiff': 'no difference',
    'explorer.noBlocks': "Period blocks are not part of this claim's test design.",
    'explorer.noYearly': 'Year-by-year detail is not available for this claim.',
    'explorer.erasNoOverlap': 'The three era intervals do not all overlap.',
    'share.title': 'Share the verdict',
    'share.download': 'Download card',
    'claim.back': '⟵ All claims',
    'claim.place': 'Place',
    'claim.claimNo': 'Claim',
    'claim.definition': 'Tested definition',
    'claim.interpretation': 'Interpretation',
    'claim.proxy': 'proxy',
    'claim.proxyNote': 'Note: ',
    'claim.source': 'Source',
    'claim.sourceHint': 'Tap to show the original wording and transliteration',
    'claim.originalText': 'Original text',
    'claim.transliteration': 'Transliteration',
    'claim.predict.title': 'Place your bet — before you see the verdict',
    'claim.predict.text': 'Under this definition, at this place, does the saying hold?',
    'claim.predict.true': 'Bet — it holds',
    'claim.predict.false': 'Bet — it does not hold',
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
    'verdict.not_supported': 'Not supported',
    'verdict.not_testable': 'Not testable',
    'verdict.inconclusive': 'Inconclusive',
    'banner.youPredicted': 'You predicted',
    'banner.dataSays': 'the data says',
    'banner.true': 'it holds',
    'banner.false': 'it does not hold',
    'banner.partial': 'it partially holds',
    'banner.inconclusive': 'inconclusive versus chance',
    'banner.calledIt': 'You called it',
    'banner.agree': 'The court sides with you ✓',
    'banner.disagree': 'The court ruled against your call',
    'banner.partialNeutral': 'No decisive verdict — no winner in this bet',
    'stamp.supported': 'SUPPORTED',
    'stamp.partially_supported': 'PARTIALLY SUPPORTED',
    'stamp.not_supported': 'NOT SUPPORTED',
    'stamp.inconclusive': 'INCONCLUSIVE',
    'stamp.not_testable': 'NOT TESTABLE',
    'stamp.app': 'PROVERB COURT',
    'stamp.insufficient_data': 'INSUFFICIENT DATA',
    'verdict.insufficient_data': 'Insufficient data',
    'verdict.ex.rankPass': 'Ranked first in {rate} of {n} years [{lo}–{hi}] — clears the declared 50% decision bar, {lift}× the {chance} chance rate.',
    'verdict.ex.rankFailAbove': 'Ranked first in only {rate} of {n} years [{lo}–{hi}] — above the {chance} chance rate but below the 50% decision bar declared for a most-years claim; another month tops the ranking in most years.',
    'verdict.ex.rankFailBelow': 'Ranked first in only {rate} of {n} years [{lo}–{hi}] — even under the {chance} chance rate; the saying fails outright.',
    'verdict.ex.propPass': 'Holds in {rate} of {n} years [{lo}–{hi}] — far above the {chance} chance rate.',
    'verdict.ex.propFail': 'Holds in only {rate} of {n} years [{lo}–{hi}] — the interval does not clear the {chance} chance rate.',
    'verdict.ex.condPass': 'When the trigger hits ({condN} years), the rate rises to {condRate} versus a {base} base rate; the difference interval [{lo}–{hi}] excludes zero.',
    'verdict.ex.condFail': 'When the trigger hits ({condN} years), the rate is {condRate} versus a {base} base rate; the difference interval [{lo}–{hi}] excludes zero — below it.',
    'verdict.ex.condInc': 'When the trigger hits ({condN} years), the rate is {condRate} versus a {base} base rate; the difference interval [{lo}–{hi}] includes zero, so the data cannot settle this saying.',
    'verdict.ex.sharePass': 'In {condN} trigger years the share averaged {tShare} versus {nShare} in other years; the difference interval [{lo}–{hi}] excludes zero.',
    'verdict.ex.shareFail': 'In {condN} trigger years the share averaged {tShare} versus {nShare} in other years; the difference interval [{lo}–{hi}] excludes zero — below it.',
    'verdict.ex.shareInc': 'In {condN} trigger years the share averaged {tShare} versus {nShare} in other years; the difference interval [{lo}–{hi}] includes zero, so the data cannot settle this saying.',
    'verdict.ex.tercPass': 'After a lion start ({lionN} years), the exit was lamb-like in {hits} of them ({rate} [{lo}–{hi}]) — the interval clears the one-in-three chance rate.',
    'verdict.ex.tercFail': 'After a lion start ({lionN} years), the exit was lamb-like in only {hits} of them ({rate} [{lo}–{hi}]) — the interval sits under one-in-three.',
    'verdict.ex.tercInc': 'After a lion start ({lionN} years), the exit was lamb-like in {hits} of them ({rate} [{lo}–{hi}]) — the interval straddles one-in-three, so chance is not ruled out.',
    'verdict.ex.ivl': '95% interval',
    'verdict.ex.observed': 'observed',
    'verdict.ex.chanceMark': 'chance',
    'verdict.ex.zeroMark': 'no effect',
    'home.evidence': '76 years of daily weather · 13 places · every verdict shows its odds',
    'home.statYearsNum': '76',
    'home.statYears': 'years of daily weather',
    'home.statSayingsNum': '9',
    'home.statSayings': 'sayings on trial',
    'home.statRulingsNum': '5',
    'home.statRulings': 'possible rulings',
    'home.howTitle': 'How rulings work',
    'home.howText': 'Each saying becomes a testable definition, then its rate is compared against chance with a 95% interval on 1950-2025 ERA5 data. The ruling is supported, partially supported, not supported or inconclusive. A saying with no usable data is marked not testable.',
    'home.howCta': 'Read the methodology',
    'why.title': 'Why this matters',
    'why.lead': 'A teacher or journalist can test a folk saying against 76 years of reanalysis data, see the hit rate with a 95% confidence interval, and decide whether to teach it, quote it or retire it.',
    'why.example': 'Example from the stored verdicts: "{saying}", {interp} definition, {place}, Coptic years {from} to {to} A.M.: hit in {hits} of {n} years ({rate}, 95% interval {lo} to {hi}). Verdict: {verdict}.',
    'why.caveat': 'The data is ERA5 reanalysis, not a station record. The declared criterion (50% decision bar and 2x lift over chance) is our own, not a mathematical requirement of the saying.',
    'tour.cta': 'Take the 60 second tour',
    'tour.dismiss': 'Dismiss tour',
    'tour.title': 'A four-step tour',
    'tour.s1.title': 'Pick a saying and a place',
    'tour.s1.text': 'Choose a place with the buttons below, then open a claim. This tour uses Touba in Cairo, a different case from the example above, so your bet stays blind.',
    'tour.s1.go': 'Go to the place buttons',
    'tour.s2.title': 'Place a bet before the verdict',
    'tour.s2.text': 'The verdict stays hidden until you bet.',
    'tour.s2.go': 'Open Touba in Cairo',
    'tour.s3.title': 'Read the evidence and the interval',
    'tour.s3.text': 'After you bet, the same page shows the hit rate, the Wilson 95% interval, the chance baseline and then the evidence file.',
    'tour.s4.title': 'Try the Science Lab or the Classroom',
    'tour.s4.text': 'Test your own hypothesis in the Science Lab, or run the Classroom.',
    'tour.s4.lab': 'Open the Science Lab',
    'tour.s4.classroom': 'Open the Classroom',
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
    'explore.title': 'Exploratory playground',
    'explore.badge': 'EXPLORATORY',
    'explore.note': 'Move the thresholds and watch the raw statistics recompute live — same engine, same data. This never changes the published verdict above.',
    'explore.reset': 'Reset to published defaults',
    'explore.computing': 'computing…',
    'explore.error': 'Could not compute right now',
    'explore.noResult': 'No result at these values',
    'explore.param.thresholdGust': 'Gale-day threshold',
    'explore.param.thresholdRain': 'Rain threshold',
    'explore.param.window': 'Window length',
    'explore.param.minWet': 'Min wet days',
    'explore.param.minShare': 'Required share',
    'explore.param.earlyDays': 'Early-March days',
    'explore.param.lateDays': 'Late-March days',
    'explore.unit.kmh': 'km/h',
    'explore.unit.mm': 'mm',
    'explore.unit.days': 'days',
    'explore.unit.pct': '%',
    'explore.result.rate': 'Hit rate',
    'explore.result.interval': 'Wilson 95% interval',
    'explore.result.n': 'Years',
    'explore.result.cond': 'When condition holds',
    'explore.result.base': 'All years',
    'explore.result.condN': 'Condition years',
  }
};

const PLACES = Object.fromEntries(LOCATIONS.filter((l) => l.status === 'validated').map((l) => [l.id, { ar: l.name.ar, en: l.name.en }]));

const storage = (typeof localStorage !== 'undefined') ? localStorage : { getItem: () => null, setItem: () => {} };
let currentLang = storage.getItem('pc-lang') || 'en';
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
  storage.setItem('pc-lang', lang);
  if (typeof document !== 'undefined') {
    document.documentElement.lang = lang;
    document.documentElement.dir = (lang === 'ar') ? 'rtl' : 'ltr';
  }
  for (const fn of listeners) fn(lang);
}

export function applyDocumentLang() {
  if (typeof document !== 'undefined') {
    document.documentElement.lang = currentLang;
    document.documentElement.dir = (currentLang === 'ar') ? 'rtl' : 'ltr';
  }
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

export { translations, PLACES };

// ── "How to read this verdict" strings (Phase 1.5, added 2026-12-01) ──────────
Object.assign(translations.en, {
  'reading.title': 'How to read this verdict',
  'reading.tested.h': 'What was tested',
  'reading.tested.b': 'The saying, turned into one measurable rule. The developer chose that rule; the proverb did not. Other readings of the saying are possible.',
  'reading.prov.blind.h': 'Rule history',
  'reading.prov.blind.b': 'This rule was committed together with its first verdict. It was not pre-registered, so nothing outside our own record shows it was set before the numbers.',
  'reading.prov.pinned.h': 'Rule history',
  'reading.prov.pinned.b': 'This rule was pinned after an earlier exploratory look at the same data, so treat the result as less independent than a test whose rule was set first.',
  'reading.sure.h': 'How sure is it?',
  'reading.sure.b': 'The interval is the range this record is consistent with. A different stretch of years could land elsewhere. The data is ERA5 reanalysis, a model estimate on a coarse grid, not a station record.',
  'reading.not.h': 'What it does not show',
  'reading.not.b': 'One measurable version of a saying, in one place, does not prove or disprove the whole tradition behind it.',
  'reading.inc': 'Inconclusive means the data cannot settle it. It is not evidence that the saying is false.',
  'reading.seasonal.h': 'Seasonal check',
  'reading.seasonal.c1': 'In this record {top} is also the month that is coldest most often ({rate} of years). A forecast that simply picked the usual coldest month would score the same, so the saying agrees with the seasonal cycle but adds nothing beyond it.',
  'reading.seasonal.c3': 'Expected, not computed: Babah follows Thout into the cooler season, so a drop between the two months is expected from the seasonal cycle alone. This result is a seasonal fact, not evidence that the saying forecasts anything.',
  'reading.seasonal.c2': 'In this record the month with the most gale days is {top} ({topRate} of years), not {proverb} ({rate} of years).',
});
Object.assign(translations.ar, {
  'reading.title': 'كيف تقرأ هذا الحكم',
  'reading.tested.h': 'ما الذي اختُبر',
  'reading.tested.b': 'المثل بعد تحويله إلى قاعدة واحدة قابلة للقياس. القاعدة من اختيار المطوّر وليست من المثل، وهناك قراءات أخرى ممكنة للمثل.',
  'reading.prov.blind.h': 'تاريخ القاعدة المنشورة',
  'reading.prov.blind.b': 'حُفظت هذه القاعدة في سجل المشروع مع أول حكم لها. ولم تُسجَّل تسجيلًا مسبقًا، فلا يوجد خارج سجلّنا نحن ما يثبت أنها وُضعت قبل الأرقام.',
  'reading.prov.pinned.h': 'تاريخ القاعدة',
  'reading.prov.pinned.b': 'ثُبّتت هذه القاعدة بعد نظرة استكشافية سابقة على البيانات نفسها، فالنتيجة أقل استقلالًا من اختبار وُضعت قاعدته قبل أي نظرة على البيانات.',
  'reading.sure.h': 'ما درجة اليقين؟',
  'reading.sure.b': 'الفاصل هو النطاق الذي يتسق مع هذا السجل. وقد تعطي فترة أخرى من السنوات نتيجة مختلفة. البيانات من إعادة تحليل ERA5، وهي تقدير نموذجي على شبكة واسعة، وليست سجل محطة.',
  'reading.not.h': 'ما لا يثبته الحكم',
  'reading.not.b': 'نسخة واحدة قابلة للقياس من المثل في مكان واحد لا تثبت التراث كله ولا تنفيه.',
  'reading.inc': 'غير حاسم يعني أن البيانات لا تستطيع الفصل. وهذا ليس دليلًا على أن المثل خاطئ.',
  'reading.seasonal.h': 'فحص موسمي',
  'reading.seasonal.c1': 'في هذا السجل {top} هو أيضًا الشهر الأبرد في أكثر السنوات ({rate} من السنوات). وتوقّع يختار الشهر الأبرد المعتاد فقط كان سيحقق النسبة نفسها، فالمثل يوافق دورة الفصول لكنه لا يضيف عليها شيئًا.',
  'reading.seasonal.c3': 'ملاحظة متوقعة وليست محسوبة من البيانات: تأتي بابة بعد توت والفصل يتجه إلى البرودة، فانخفاض الحرارة بين الشهرين متوقع من دورة الفصول وحدها. هذه النتيجة حقيقة موسمية، وليست دليلًا على أن المثل يتنبأ بشيء.',
  'reading.seasonal.c2': 'في هذا السجل الشهر الأكثر أيام عواصف هو {top} ({topRate} من السنوات)، وليس {proverb} ({rate} من السنوات).',
});
