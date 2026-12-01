// calendar_data.js — content for the Coptic Calendar screen.
// Source: Sanad's cultural notes (2026-12-01), which label every item [DOC] / [PRESS] / [FOLK].
// Rules kept here on purpose:
//  - Gregorian dates are NOT stored. They are computed from the Coptic year in engine/calendar.js.
//  - Only sayings with a printed source are listed. Month 13 (an-Nasi) has none and says so.
//  - Variants are listed side by side, never merged.
//  - No god-of-storms / god-of-rain etymologies, no invented sayings.
//  - Which month a case tests comes from the claim files, not from this list (CLAIM_MONTH below mirrors them).

export const CLAIM_MONTH = { 2: 'C3', 5: 'C1', 6: 'C2' };

// status: DOC documented, PRESS press-reported. recon: Arabic script is a back-transliteration (provisional).
export const SEASON = { 1: 'akhet', 2: 'akhet', 3: 'akhet', 4: 'akhet', 5: 'peret', 6: 'peret', 7: 'peret', 8: 'peret', 9: 'shemu', 10: 'shemu', 11: 'shemu', 12: 'shemu', 13: null };

export const SOURCES = {
  cce: { en: 'Coptic Encyclopedia', ar: 'الموسوعة القبطية' },
  ahram: { en: 'Ahram Gate', ar: 'بوابة الأهرام' },
  press: { en: 'Egyptian press, 2015-2025 (Ahram 2015, Al Watan, Maspero, Youm7)', ar: 'الصحافة المصرية، من ٢٠١٥ إلى ٢٠٢٥ (الأهرام ٢٠١٥، الوطن، ماسبيرو، اليوم السابع)' },
  nma: { en: 'National Media Authority', ar: 'الهيئة الوطنية للإعلام' },
};

export const SAYINGS = {
  1: [
    { ar: 'توت رى ولا تفوت', en: 'In Tout, irrigate, or lose it.', status: 'DOC', src: 'cce' },
    { ar: 'توت يقول للحر موت', en: 'Tout says to the heat: die.', status: 'PRESS', src: 'nma' },
  ],
  2: [
    { ar: 'بابة خُشّ واقفل الدرابة', en: 'In Babah, go inside and close up against the cold.', status: 'DOC', src: 'cce' },
    { ar: 'إن صحّ زرع بابة يبقى رزق الغلابة', en: "If Babah's sowing comes good, it is the poor man's living.", status: 'PRESS', src: 'ahram', variantOf: 'baba' },
    { ar: 'إن شحّ زرع بابة غلب القوم النهابة', en: "If Babah's sowing is scarce, the marauders overcome the people.", status: 'DOC', src: 'cce', recon: true, variantOf: 'baba' },
  ],
  3: [
    { ar: 'هاتور أبو الذهب المنثور', en: 'Hatour, father of scattered gold.', status: 'DOC', src: 'cce' },
    { ar: 'إن فاتك زرع هاتور اصبر لما السنة تدور', en: 'If you miss Hatour\'s sowing, wait for the year to come round.', status: 'DOC', src: 'cce' },
  ],
  4: [
    { ar: 'كيهك صباحك مساك', en: 'Kiahk: your morning is your evening.', status: 'DOC', src: 'cce' },
  ],
  5: [
    { ar: 'طوبة تخلي الشابة كركوبة', en: 'Touba turns a young woman into a crone.', status: 'DOC', src: 'cce' },
    { ar: 'طوبة أبو البرد والعنوبة', en: 'Touba, father of cold and of aches.', status: 'DOC', src: 'cce' },
    { ar: 'أبرد من مية طوبة', en: "Colder than Touba's water.", status: 'DOC', src: 'cce' },
  ],
  6: [
    { ar: 'أمشير أبو الزعابيب الكتير', en: 'Amshir, father of the many whirlwinds.', status: 'PRESS', src: 'press' },
    { ar: 'الاسم طوبة والفعل أمشير', en: 'The name is Touba, the deed is Amshir.', status: 'DOC', src: 'cce' },
    { ar: 'أمشير يقول للزرع سير بلا تعسير', en: 'Amshir says to the crop: go on, without hardship.', status: 'DOC', src: 'cce' },
  ],
  7: [
    { ar: 'برمهات روح الغيط وهات', en: 'In Baramhat, go to the field and bring it all in.', status: 'DOC', src: 'cce' },
  ],
  8: [
    { ar: 'في برمودة دق العمودة', en: 'In Baramouda, strike the threshing post.', status: 'DOC', src: 'cce' },
  ],
  9: [
    { ar: 'بشنس يكنس الغيط كنس', en: 'Bashans sweeps the field clean.', status: 'DOC', src: 'cce' },
  ],
  10: [
    { ar: 'بؤونة تفلق الحجر', en: 'Paoni splits the stone.', status: 'DOC', src: 'cce', recon: true },
  ],
  11: [
    { ar: 'أبيب طبّاخ العنب والتين', en: 'Epip, cook of the grapes and figs.', status: 'DOC', src: 'cce' },
  ],
  12: [
    { ar: 'مسرى تجري فيها كل ترعة عسرة', en: 'In Mesori every dry canal runs.', status: 'DOC', src: 'cce' },
  ],
  13: [],
};
