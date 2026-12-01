// lab_i18n.js — Science Lab strings (EN / AR) and the natural-language hypothesis statement.
// Arabic wording is a first draft pending native review (flagged in docs/SPEC_CHECKLIST.md, Phase 9).
import { translations, getLang, formatNumber, placeName } from './i18n.js';

Object.assign(translations.en, {
  'nav.cases': 'Cases', 'nav.lab': 'Science Lab', 'nav.calendar': 'Calendar', 'nav.challenge': 'Challenge', 'nav.classroom': 'Classroom', 'nav.label': 'Main navigation',
  'lab.title': 'Science Lab',
  'lab.intro': 'Test your own weather hypothesis against the same 76 years of ERA5 data and the same engine as the published verdicts. Results here are exploratory and never change a published verdict.',
  'lab.step1': '1. Formulate', 'lab.step2': '2. Predict', 'lab.step3': '3. Lock (optional)', 'lab.step4': '4. Run and inspect',
  'lab.template': 'Question type',
  'lab.tpl.rank': 'Is this month the lowest or highest?',
  'lab.tpl.frequency': 'How often does this event happen?',
  'lab.tpl.vs_prev': 'Is this month higher than the month before?',
  'lab.tpl.conditional': 'Does one event go with a later event?',
  'lab.place': 'City', 'lab.calendar': 'Calendar', 'lab.cal.coptic': 'Coptic', 'lab.cal.gregorian': 'Gregorian',
  'lab.month': 'Month', 'lab.periodKind': 'Period', 'lab.pk.month': 'Whole month', 'lab.pk.range': 'Date range',
  'lab.from': 'From', 'lab.to': 'To', 'lab.day': 'Day', 'lab.variable': 'Climate variable', 'lab.stat': 'Measure',
  'lab.threshold': 'Threshold', 'lab.k': 'At least this many days', 'lab.direction': 'Direction',
  'lab.dir.lowest': 'Lowest', 'lab.dir.highest': 'Highest', 'lab.dir.higher': 'Higher', 'lab.dir.lower': 'Lower',
  'lab.years': 'Years analysed', 'lab.yearFrom': 'First year', 'lab.yearTo': 'Last year',
  'lab.trigger': 'Trigger event (first)', 'lab.outcome': 'Outcome event (later)',
  'lab.var.tmin': 'Daily minimum temperature', 'lab.var.tmax': 'Daily maximum temperature', 'lab.var.wind': 'Daily mean wind speed',
  'lab.var.gust': 'Daily maximum wind gust', 'lab.var.precip': 'Daily precipitation',
  'lab.varShort.tmin': 'daily minimum temperature', 'lab.varShort.tmax': 'daily maximum temperature', 'lab.varShort.wind': 'daily mean wind speed',
  'lab.varShort.gust': 'daily maximum wind gust', 'lab.varShort.precip': 'daily precipitation',
  'lab.unit.C': '°C', 'lab.unit.kmh': 'km/h', 'lab.unit.mm': 'mm',
  'lab.stat.mean': 'Monthly average', 'lab.stat.total': 'Monthly total', 'lab.stat.days_ge': 'Days at or above a threshold', 'lab.stat.days_le': 'Days at or below a threshold',
  'lab.statement.h': 'What will be tested', 'lab.def.h': 'Operational definition',
  'lab.def.b': 'Complete years only (a year with more than 1% missing days in any needed window is excluded). A tie for first place is not a hit. Intervals are 95%.',
  'lab.invalid': 'This combination cannot be run: ',
  'lab.predict.q': 'Before you run it, what do you expect?',
  'lab.predict.yes': 'Yes, more often than not', 'lab.predict.no': 'No, less often than not', 'lab.predict.unsure': 'I am not sure',
  'lab.predict.need': 'Choose a prediction first, then run.',
  'lab.lock': 'Lock this definition before I see the result', 'lab.locked': 'Locked on this device at {time} (fingerprint {hash}).',
  'lab.lock.note': 'A local lock only records, on this device, what you defined first. It is not formal external pre-registration.',
  'lab.run': 'Run the experiment', 'lab.reset': 'Reset', 'lab.running': 'Running…',
  'lab.exploratory': 'EXPLORATORY', 'lab.exploratory.note': 'You changed the definition after seeing a result, so this analysis is exploratory.',
  'lab.confirmatory': 'LOCKED FIRST', 'lab.confirmatory.note': 'The definition matches the one you locked before running.',
  'lab.unlocked': 'NOT LOCKED',
  'lab.res.title': 'Result', 'lab.res.observed': 'Observed', 'lab.res.years': 'Complete years used', 'lab.res.excluded': 'Excluded years',
  'lab.res.ci': '95% interval', 'lab.res.hits': 'years that met the definition',
  'lab.res.yourCall': 'Your prediction was', 'lab.res.timing': 'Computed in {ms} ms in your browser.',
  'lab.ref.h': 'Reference points', 'lab.ref.uniform': 'Uniform random reference: a month picked at random would win in {rate} of years. This is a reference, not evidence of skill.',
  'lab.ref.uniform50': 'Even-odds reference: {rate}. With no consistent seasonal direction, about half of years would go each way.',
  'lab.ref.seasonal': 'Seasonal climatology: always forecasting the usual winner ({top}) would score {rate} (leave-one-year-out). A saying only adds information if it beats this.',
  'lab.ref.otherMonths': 'Same event in the other 12-month periods: on average {rate} of years (range {lo} to {hi}). Descriptive, not a test.',
  'lab.ref.nonTrigger': 'In the other years the outcome happened in {rate} of years ({hits} of {n}).',
  'lab.cond.table': 'Trigger years: {a} of {b} had the outcome. Other years: {c} of {d}. Difference {diff} (95% interval {lo} to {hi}); Fisher exact p = {p}.',
  'lab.meanDiff': 'Average difference between the two months: {m} {u} (95% interval {lo} to {hi}, {n} years).',
  'lab.c.h': 'Plain-language reading',
  'lab.c.rank_above': 'The interval is entirely above the uniform reference, so this month beats a random pick. Check the seasonal reference to see whether it adds anything beyond the usual seasonal pattern.',
  'lab.c.rank_overlaps': 'The interval overlaps the uniform reference, so these years cannot separate this month from a random pick.',
  'lab.c.rank_below': 'The interval is entirely below the uniform reference: this month wins less often than a random pick would.',
  'lab.c.vs_prev_above': 'The interval is entirely above even odds: this month is usually the one that comes out higher.',
  'lab.c.vs_prev_overlaps': 'The interval includes even odds, so the data cannot say which month usually comes out higher.',
  'lab.c.vs_prev_below': 'The interval is entirely below even odds: this month usually comes out lower.',
  'lab.c.freq': 'This is a frequency: the share of years with the event. It is not a test against anything.',
  'lab.c.cond_above': 'Years with the trigger were more likely to have the outcome, and the interval of the difference is above zero. This is an association in this record, not a cause.',
  'lab.c.cond_overlaps': 'The interval of the difference includes zero, so the data cannot say whether the trigger goes with the outcome. That is not evidence that it does not.',
  'lab.c.cond_below': 'Years with the trigger were less likely to have the outcome, and the interval of the difference is below zero. This is an association, not a cause.',
  'lab.c.insufficient': 'Too few years to compare: both the trigger years and the other years need at least 5.',
  'lab.lim.h': 'Limits of this result',
  'lab.lim.reanalysis': 'Data is ERA5 reanalysis on a grid of about 25 km, not station records.',
  'lab.lim.ties': 'Years where several months tie for first count as misses.',
  'lab.lim.short': 'About 75 years is a short record; trends such as warming are not modelled.',
  'lab.lim.definition': 'The result is only about this exact definition, not about the whole saying or tradition.',
  'lab.lim.seasonalTrend': 'Two neighbouring months usually differ because of the season itself, so a high hit rate can be seasonal rather than interesting.',
  'lab.lim.overlapNone': 'Trigger years and other years are separate groups, so nothing is counted twice.',
  'lab.lim.causation': 'Association is not causation.',
  'lab.err.k': 'The event needs {k} days but the period has only {n}, so it could never happen.',
  'lab.err.feb29': '29 February cannot start or end a range because it exists only in leap years.',
  'lab.err.rangeOrder': 'The range ends before it starts.',
  'lab.err.range': 'The dates do not fit their months, or the range runs across the end of the year.',
  'lab.err.order': 'The outcome period must start after the trigger period ends.',
  'lab.err.years': 'Choose years between {a} and {b}, spanning at least {n} years.',
  'lab.err.yearsOrder': 'The first year must not come after the last year.',
  'lab.err.threshold': 'The threshold is outside the range this variable allows.',
  'lab.err.generic': 'This combination of settings cannot be tested.',
  'lab.err.crossYear': 'Ranges that cross the year boundary are not supported. Split them into two single-year experiments.',
  'lab.c.insufficientYears': 'Too few usable years to draw a conclusion: at least 10 years are needed after excluding years with missing data.',
  'lab.lim.monthLength': 'Gregorian months differ in length (28 to 31 days), so a count of days reaches the threshold more easily in longer months.',
  'lab.lim.perDay': 'Gregorian months differ in length, so counts and totals are compared per day.',
  'lab.viz.h': 'Year by year', 'lab.viz.hit': 'Met the definition', 'lab.viz.miss': 'Did not', 'lab.viz.excl': 'Excluded',
  'lab.table.toggle': 'Show the data as a table', 'lab.table.filter': 'Show', 'lab.f.all': 'All years', 'lab.f.hit': 'Met', 'lab.f.miss': 'Did not meet',
  'lab.col.year': 'Year', 'lab.col.value': 'Value', 'lab.col.rank': 'Rank of 12', 'lab.col.winner': 'Winning month', 'lab.col.hit': 'Met?', 'lab.col.prev': 'Month before',
  'lab.col.diff': 'Difference', 'lab.col.trig': 'Trigger?', 'lab.col.out': 'Outcome?', 'lab.col.tie': 'tie',
  'lab.yes': 'Yes', 'lab.no': 'No',
  'lab.export.h': 'Save and share', 'lab.save': 'Save on this device', 'lab.saved': 'Saved.', 'lab.copy': 'Copy link', 'lab.copied': 'Link copied.',
  'lab.copyFail': 'Copy failed. Select the address bar to copy the link.', 'lab.csv': 'Download CSV', 'lab.report': 'Download report (JSON)',
  'lab.mine.h': 'Your saved experiments', 'lab.mine.none': 'Nothing saved yet.', 'lab.open': 'Open', 'lab.delete': 'Delete',
  'lab.storageOff': 'Saving is unavailable in this browser. Links and downloads still work.',
  'lab.linkBad': 'That experiment link is not valid, so it was ignored.',
  'lab.ex.h': 'Try an example', 'lab.ex.touba': 'Touba: coldest Coptic month?', 'lab.ex.july': 'Cairo: hot Julys', 'lab.ex.feb': 'London: wet February, wet March?',
  'lab.err.thresholdRange': 'Threshold must be between {lo} and {hi}.',
});

Object.assign(translations.ar, {
  'nav.cases': 'الدعاوى', 'nav.lab': 'معمل العلوم', 'nav.calendar': 'التقويم', 'nav.challenge': 'التحدي', 'nav.classroom': 'الفصل', 'nav.label': 'التنقل الرئيسي',
  'lab.title': 'معمل العلوم',
  'lab.intro': 'اختبر فرضيتك عن الطقس على نفس ٧٦ سنة من بيانات ERA5 وبنفس المحرك الذي حسب الأحكام المنشورة. النتائج هنا استكشافية ولا تغيّر أي حكم مُثبَّت.',
  'lab.step1': '١. صُغ الفرضية', 'lab.step2': '٢. توقّع', 'lab.step3': '٣. ثبّت (اختياري)', 'lab.step4': '٤. شغّل وافحص',
  'lab.template': 'نوع السؤال',
  'lab.tpl.rank': 'هل هذا الشهر الأقل أو الأعلى؟',
  'lab.tpl.frequency': 'كم مرة يحدث هذا الحدث؟',
  'lab.tpl.vs_prev': 'هل هذا الشهر أعلى من الشهر الذي قبله؟',
  'lab.tpl.conditional': 'هل يرتبط حدث بحدث لاحق؟',
  'lab.place': 'المدينة', 'lab.calendar': 'التقويم', 'lab.cal.coptic': 'القبطي', 'lab.cal.gregorian': 'الميلادي',
  'lab.month': 'الشهر', 'lab.periodKind': 'الفترة', 'lab.pk.month': 'شهر كامل', 'lab.pk.range': 'نطاق تواريخ',
  'lab.from': 'من', 'lab.to': 'إلى', 'lab.day': 'اليوم', 'lab.variable': 'المتغير المناخي', 'lab.stat': 'المقياس',
  'lab.threshold': 'العتبة', 'lab.k': 'عدد الأيام على الأقل', 'lab.direction': 'الاتجاه',
  'lab.dir.lowest': 'الأقل', 'lab.dir.highest': 'الأعلى', 'lab.dir.higher': 'أعلى', 'lab.dir.lower': 'أقل',
  'lab.years': 'السنوات المحللة', 'lab.yearFrom': 'أول سنة', 'lab.yearTo': 'آخر سنة',
  'lab.trigger': 'الحدث الأول (المُحفِّز)', 'lab.outcome': 'الحدث اللاحق (النتيجة)',
  'lab.var.tmin': 'درجة الحرارة الصغرى اليومية', 'lab.var.tmax': 'درجة الحرارة العظمى اليومية', 'lab.var.wind': 'متوسط سرعة الرياح اليومي',
  'lab.var.gust': 'أقصى هبّة رياح يومية', 'lab.var.precip': 'الأمطار اليومية',
  'lab.varShort.tmin': 'درجة الحرارة الصغرى اليومية', 'lab.varShort.tmax': 'درجة الحرارة العظمى اليومية', 'lab.varShort.wind': 'متوسط سرعة الرياح اليومي',
  'lab.varShort.gust': 'أقصى هبّة رياح يومية', 'lab.varShort.precip': 'الأمطار اليومية',
  'lab.unit.C': '°م', 'lab.unit.kmh': 'كم/س', 'lab.unit.mm': 'مم',
  'lab.stat.mean': 'المتوسط الشهري', 'lab.stat.total': 'المجموع الشهري', 'lab.stat.days_ge': 'أيام عند العتبة أو فوقها', 'lab.stat.days_le': 'أيام عند العتبة أو تحتها',
  'lab.statement.h': 'ما الذي سيُختبر', 'lab.def.h': 'التعريف الإجرائي',
  'lab.def.b': 'السنوات الكاملة فقط (تُستبعد السنة التي ينقص فيها أكثر من ١٪ من الأيام في أي فترة مطلوبة). التعادل على المركز الأول لا يُحسب إصابة. الفواصل بثقة ٩٥٪.',
  'lab.invalid': 'لا يمكن تشغيل هذا الاختيار: ',
  'lab.predict.q': 'قبل التشغيل، ماذا تتوقع؟',
  'lab.predict.yes': 'نعم، في أغلب السنوات', 'lab.predict.no': 'لا، في أقل السنوات', 'lab.predict.unsure': 'لست متأكدًا',
  'lab.predict.need': 'اختر توقعًا أولًا ثم شغّل.',
  'lab.lock': 'ثبّت هذا التعريف قبل أن أرى النتيجة', 'lab.locked': 'ثُبّت على هذا الجهاز في {time} (البصمة {hash}).',
  'lab.lock.note': 'التثبيت المحلي يسجّل على هذا الجهاز فقط ما عرّفته أولًا. وهو ليس تسجيلًا مسبقًا رسميًا لدى جهة خارجية.',
  'lab.run': 'شغّل التجربة', 'lab.reset': 'إعادة ضبط', 'lab.running': 'جارٍ التشغيل…',
  'lab.exploratory': 'استكشافي', 'lab.exploratory.note': 'غيّرت التعريف بعد أن رأيت نتيجة، فهذا التحليل استكشافي.',
  'lab.confirmatory': 'مُثبَّت أولًا', 'lab.confirmatory.note': 'التعريف يطابق ما ثبّتّه قبل التشغيل.',
  'lab.unlocked': 'غير مُثبَّت',
  'lab.res.title': 'النتيجة', 'lab.res.observed': 'المرصود', 'lab.res.years': 'السنوات الكاملة المستخدمة', 'lab.res.excluded': 'سنوات مستبعدة',
  'lab.res.ci': 'فاصل ٩٥٪', 'lab.res.hits': 'سنة حققت التعريف',
  'lab.res.yourCall': 'توقعك كان', 'lab.res.timing': 'حُسبت في {ms} مللي ثانية داخل متصفحك.',
  'lab.ref.h': 'نقاط مرجعية', 'lab.ref.uniform': 'المرجع العشوائي المنتظم: شهر يُختار بالصدفة كان سيفوز في {rate} من السنوات. هذا مرجع وليس دليلًا على مهارة.',
  'lab.ref.uniform50': 'مرجع تساوي الفرص: {rate}. بلا اتجاه موسمي ثابت يذهب نحو نصف السنوات في كل اتجاه.',
  'lab.ref.seasonal': 'مناخ الموسم: لو توقعنا دائمًا الفائز المعتاد ({top}) لحقق {rate} (بطريقة استبعاد سنة في كل مرة). لا يضيف المثل معلومة إلا إذا تفوّق على هذا.',
  'lab.ref.otherMonths': 'نفس الحدث في فترات الأشهر الأخرى: بمتوسط {rate} من السنوات (من {lo} إلى {hi}). وصف فقط وليس اختبارًا.',
  'lab.ref.nonTrigger': 'في بقية السنوات وقعت النتيجة في {rate} من السنوات ({hits} من {n}).',
  'lab.cond.table': 'سنوات المُحفِّز: {a} من {b} وقعت فيها النتيجة. بقية السنوات: {c} من {d}. الفرق {diff} (فاصل ٩٥٪ من {lo} إلى {hi})، واختبار فيشر الدقيق: القيمة الاحتمالية = {p}.',
  'lab.meanDiff': 'متوسط الفرق بين الشهرين: {m} {u} (فاصل ٩٥٪ من {lo} إلى {hi}، {n} سنة).',
  'lab.c.h': 'القراءة المبسطة',
  'lab.c.rank_above': 'الفاصل كله فوق المرجع العشوائي، فهذا الشهر يتفوق على الاختيار بالصدفة. راجع المرجع الموسمي لتعرف هل يضيف شيئًا فوق النمط الموسمي المعتاد.',
  'lab.c.rank_overlaps': 'الفاصل يتداخل مع المرجع العشوائي، فهذه السنوات لا تفصل بين هذا الشهر والاختيار بالصدفة.',
  'lab.c.rank_below': 'الفاصل كله تحت المرجع العشوائي: هذا الشهر يفوز أقل مما كان سيفوز اختيار بالصدفة.',
  'lab.c.vs_prev_above': 'الفاصل كله فوق تساوي الفرص: هذا الشهر هو الأعلى في الغالب.',
  'lab.c.vs_prev_overlaps': 'الفاصل يشمل تساوي الفرص، فالبيانات لا تقول أي الشهرين هو الأعلى في الغالب.',
  'lab.c.vs_prev_below': 'الفاصل كله تحت تساوي الفرص: هذا الشهر هو الأقل في الغالب.',
  'lab.c.freq': 'هذا تكرار: نسبة السنوات التي وقع فيها الحدث. وهو ليس اختبارًا مقابل شيء.',
  'lab.c.cond_above': 'كانت سنوات المُحفِّز أكثر ميلًا لوقوع النتيجة، وفاصل الفرق فوق الصفر. هذا ارتباط في هذا السجل وليس سببًا.',
  'lab.c.cond_overlaps': 'فاصل الفرق يشمل الصفر، فالبيانات لا تقول هل يرتبط المُحفِّز بالنتيجة. وهذا ليس دليلًا على أنه لا يرتبط.',
  'lab.c.cond_below': 'كانت سنوات المُحفِّز أقل ميلًا لوقوع النتيجة، وفاصل الفرق تحت الصفر. هذا ارتباط وليس سببًا.',
  'lab.c.insufficient': 'سنوات قليلة جدًا للمقارنة: يلزم ٥ سنوات على الأقل في سنوات المُحفِّز وفي بقية السنوات.',
  'lab.lim.h': 'حدود هذه النتيجة',
  'lab.lim.reanalysis': 'البيانات من إعادة تحليل ERA5 على شبكة نحو ٢٥ كم، وليست سجلات محطات.',
  'lab.lim.ties': 'السنوات التي يتعادل فيها عدة أشهر على المركز الأول تُحسب إخفاقًا.',
  'lab.lim.short': 'نحو ٧٥ سنة سجل قصير، والاتجاهات مثل الاحترار غير مُمثَّلة في النموذج.',
  'lab.lim.definition': 'النتيجة تخص هذا التعريف بالضبط، لا المثل كله ولا التراث.',
  'lab.lim.seasonalTrend': 'الشهران المتجاوران يختلفان عادة بسبب الفصل نفسه، فقد تكون النسبة العالية موسمية وليست لافتة.',
  'lab.lim.overlapNone': 'سنوات المُحفِّز وبقية السنوات مجموعتان منفصلتان، فلا شيء يُحسب مرتين.',
  'lab.lim.causation': 'الارتباط ليس سببًا.',
  'lab.err.k': 'عدد الأيام المطلوب ({k}) أكبر من عدد أيام الفترة ({n})، فلا يمكن أن يقع الحدث.',
  'lab.err.feb29': 'لا يصح أن يبدأ النطاق أو ينتهي بيوم ٢٩ فبراير، لأن هذا اليوم يوجد في السنوات الكبيسة فقط.',
  'lab.err.rangeOrder': 'نهاية النطاق قبل بدايته.',
  'lab.err.range': 'بعض التواريخ غير موجودة في شهرها، أو يمتد النطاق عبر نهاية السنة.',
  'lab.err.order': 'يجب أن تبدأ فترة النتيجة بعد انتهاء فترة المُحفِّز.',
  'lab.err.years': 'اختر سنوات بين {a} و{b}، بحيث يكون عددها {n} على الأقل.',
  'lab.err.yearsOrder': 'يجب ألا تأتي «أول سنة» بعد «آخر سنة».',
  'lab.err.threshold': 'العتبة خارج القيم التي يسمح بها هذا المتغير.',
  'lab.err.generic': 'لا يمكن اختبار هذه الإعدادات معًا.',
  'lab.err.crossYear': 'لا تُدعَم النطاقات التي تعبر حدود السنة. قسِّمها إلى تجربتين في سنة واحدة لكل منهما.',
  'lab.c.insufficientYears': 'عدد السنوات القابلة للاستخدام قليل جدًا للوصول إلى نتيجة: يلزم ١٠ سنوات على الأقل بعد استبعاد السنوات ذات البيانات الناقصة.',
  'lab.lim.monthLength': 'تختلف الأشهر الميلادية في عدد أيامها (من ٢٨ إلى ٣١ يومًا)، لذلك يسهل بلوغ عدد الأيام المطلوب في الأشهر الأطول.',
  'lab.lim.perDay': 'تختلف الأشهر الميلادية في عدد أيامها، لذلك تُقارَن أعداد الأيام والمجاميع لكل يوم.',
  'lab.viz.h': 'سنة بسنة', 'lab.viz.hit': 'حققت التعريف', 'lab.viz.miss': 'لم تحقق', 'lab.viz.excl': 'مستبعدة',
  'lab.table.toggle': 'اعرض البيانات في جدول', 'lab.table.filter': 'اعرض', 'lab.f.all': 'كل السنوات', 'lab.f.hit': 'حققت', 'lab.f.miss': 'لم تحقق',
  'lab.col.year': 'السنة', 'lab.col.value': 'القيمة', 'lab.col.rank': 'الترتيب من ١٢', 'lab.col.winner': 'الشهر الفائز', 'lab.col.hit': 'حققت؟', 'lab.col.prev': 'الشهر السابق',
  'lab.col.diff': 'الفرق', 'lab.col.trig': 'مُحفِّز؟', 'lab.col.out': 'نتيجة؟', 'lab.col.tie': 'تعادل',
  'lab.yes': 'نعم', 'lab.no': 'لا',
  'lab.export.h': 'احفظ وشارك', 'lab.save': 'احفظ على هذا الجهاز', 'lab.saved': 'تم الحفظ.', 'lab.copy': 'انسخ الرابط', 'lab.copied': 'تم نسخ الرابط.',
  'lab.copyFail': 'تعذّر النسخ. حدّد شريط العنوان لنسخ الرابط.', 'lab.csv': 'نزّل جدول البيانات', 'lab.report': 'نزّل التقرير الكامل',
  'lab.mine.h': 'تجاربك المحفوظة', 'lab.mine.none': 'لا شيء محفوظ بعد.', 'lab.open': 'افتح', 'lab.delete': 'احذف',
  'lab.storageOff': 'الحفظ غير متاح في هذا المتصفح. الروابط والتنزيلات تعمل كالمعتاد.',
  'lab.linkBad': 'رابط التجربة غير صالح فتم تجاهله.',
  'lab.ex.h': 'جرّب مثالًا', 'lab.ex.touba': 'طوبة: أبرد شهر قبطي؟', 'lab.ex.july': 'القاهرة: أشهر يوليو الحارة', 'lab.ex.feb': 'لندن: فبراير ممطر ثم مارس ممطر؟',
  'lab.err.thresholdRange': 'يجب أن تكون العتبة بين {lo} و{hi}.',
});

const M = {
  coptic: {
    en: ['', 'Tout', 'Baba', 'Hatour', 'Kiahk', 'Touba', 'Amshir', 'Baramhat', 'Baramouda', 'Bashans', 'Paoni', 'Epip', 'Mesori'],
    ar: ['', 'توت', 'بابة', 'هاتور', 'كيهك', 'طوبة', 'أمشير', 'برمهات', 'برمودة', 'بشنس', 'بؤونة', 'أبيب', 'مسرى'],
  },
  gregorian: {
    en: ['', 'January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
    ar: ['', 'يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'],
  },
};
export const monthName = (cal, m) => M[cal][getLang()][m];

const T = (k) => (translations[getLang()] && translations[getLang()][k]) || translations.en[k] || k;
const fill = (s, map) => Object.entries(map).reduce((a, [k, v]) => a.replaceAll('{' + k + '}', v), s);
const UNIT = { C: 'lab.unit.C', kmh: 'lab.unit.kmh', mm: 'lab.unit.mm' };
const VARU = { tmin: 'C', tmax: 'C', wind: 'kmh', gust: 'kmh', precip: 'mm' };

function perText(cal, p) {
  const ar = getLang() === 'ar';
  if (p.kind === 'month') return monthName(cal, p.month);
  const a = `${formatNumber(p.d1)} ${monthName(cal, p.m1)}`, b = `${formatNumber(p.d2)} ${monthName(cal, p.m2)}`;
  return ar ? `من ${a} إلى ${b}` : `${a} to ${b}`;
}

function statPhrase(spec, variable, stat, thr) {
  const ar = getLang() === 'ar';
  const vn = T('lab.varShort.' + variable), u = T(UNIT[VARU[variable]]);
  const th = formatNumber(thr);
  if (stat === 'mean') return ar ? `${vn} (المتوسط الشهري)` : `average ${vn}`;
  if (stat === 'total') return ar ? 'مجموع الأمطار' : 'total rainfall';
  if (stat === 'days_ge') return ar ? `عدد الأيام التي بلغ فيها ${vn} ${th} ${u} أو أكثر` : `number of days with ${vn} of at least ${th} ${u}`;
  return ar ? `عدد الأيام التي بلغ فيها ${vn} ${th} ${u} أو أقل` : `number of days with ${vn} of at most ${th} ${u}`;
}

function eventPhrase(ev) {
  const ar = getLang() === 'ar';
  const vn = T('lab.varShort.' + ev.variable), u = T(UNIT[VARU[ev.variable]]), th = formatNumber(ev.threshold), k = formatNumber(ev.k);
  if (ar) return `${k} أيام على الأقل ${ev.stat === 'days_ge' ? 'بلغ فيها' : 'لم يتجاوز فيها'} ${vn} ${th} ${u}${ev.stat === 'days_ge' ? ' أو أكثر' : ''}`;
  return `at least ${k} days with ${vn} ${ev.stat === 'days_ge' ? 'of at least' : 'of at most'} ${th} ${u}`;
}

/** Natural-language statement of exactly what will be tested (spec must be valid). */
export function statement(spec) {
  const ar = getLang() === 'ar', cal = spec.calendar, city = placeName(spec.place);
  const y = `${formatNumber(spec.years.from)}–${formatNumber(spec.years.to)}`;
  const calName = T('lab.cal.' + cal);
  if (spec.template === 'rank') {
    const dir = spec.direction === 'lowest' ? (ar ? 'الأقل' : 'lowest') : (ar ? 'الأعلى' : 'highest');
    const stat = statPhrase(spec, spec.variable, spec.stat, spec.threshold);
    return ar
      ? `خلال ${y} في ${city}، هل كان شهر ${monthName(cal, spec.period.month)} هو صاحب ${dir === 'الأقل' ? 'أقل' : 'أعلى'} قيمة في ${stat} بين الأشهر الاثني عشر المعتادة في التقويم ${calName}؟ النتيجة هي نسبة السنوات التي حدث فيها ذلك.`
      : `Across ${y} in ${city}, was ${monthName(cal, spec.period.month)} the month with the ${dir} ${stat} of the 12 regular ${calName} months? The result is the share of years in which it was.`;
  }
  if (spec.template === 'vs_prev') {
    const stat = statPhrase(spec, spec.variable, spec.stat, spec.threshold);
    const m = spec.period.month, hi = spec.direction === 'higher';
    return ar
      ? `خلال ${y} في ${city}، هل كان ${stat} في شهر ${monthName(cal, m)} ${hi ? 'أعلى' : 'أقل'} منه في الشهر الذي قبله (${monthName(cal, m - 1)})؟ النتيجة هي نسبة السنوات التي حدث فيها ذلك.`
      : `Across ${y} in ${city}, was the ${stat} in ${monthName(cal, m)} ${hi ? 'higher' : 'lower'} than in the month before it (${monthName(cal, m - 1)})? The result is the share of years in which it was.`;
  }
  if (spec.template === 'frequency') {
    return ar
      ? `خلال ${y} في ${city}، في كم سنة شهدت الفترة (${perText(cal, spec.period)}) ${eventPhrase(spec.event)}؟`
      : `Across ${y} in ${city}, in how many years did ${perText(cal, spec.period)} (${calName}) have ${eventPhrase(spec.event)}?`;
  }
  return ar
    ? `خلال ${y} في ${city}، في السنوات التي شهدت فيها الفترة (${perText(cal, spec.trigger.period)}) ${eventPhrase(spec.trigger.event)}، هل شهدت الفترة اللاحقة (${perText(cal, spec.outcome.period)}) ${eventPhrase(spec.outcome.event)} أيضًا؟ تُقارَن سنوات المُحفِّز ببقية السنوات.`
    : `Across ${y} in ${city}, in years when ${perText(cal, spec.trigger.period)} (${calName}) had ${eventPhrase(spec.trigger.event)}, did ${perText(cal, spec.outcome.period)} also have ${eventPhrase(spec.outcome.event)}? Trigger years are compared with all other years.`;
}

export { perText, T as labT, fill as labFill, VARU };
