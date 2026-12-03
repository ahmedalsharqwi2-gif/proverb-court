// tour.js: pure logic for the home-page "60 second tour". No DOM access, so
// tests can import it in Node. Every link is an existing hash route.
// The tour never sets `bet=`: the visitor places the bet themselves. It uses a
// different case (C1) from the home-page example (C2) so the bet stays blind.

export const TOUR_CASE = { claim: 'C1', interp: 'C1-a', place: 'cairo' };
export const TOUR_STORAGE_KEY = 'pc:tour-dismissed';

// Each step: i18n keys plus zero or more route links ({ labelKey, params }).
// Step 1 happens on the home page itself, so it has an in-page action
// (focus the place buttons) instead of a route.
export const TOUR_STEPS = [
  { id: 'pick', titleKey: 'tour.s1.title', textKey: 'tour.s1.text', action: { labelKey: 'tour.s1.go', focus: 'place-picker' }, links: [] },
  { id: 'bet', titleKey: 'tour.s2.title', textKey: 'tour.s2.text', links: [{ labelKey: 'tour.s2.go', params: { ...TOUR_CASE } }] },
  { id: 'evidence', titleKey: 'tour.s3.title', textKey: 'tour.s3.text', links: [] },
  {
    id: 'explore', titleKey: 'tour.s4.title', textKey: 'tour.s4.text',
    links: [
      { labelKey: 'tour.s4.lab', params: { screen: 'lab' } },
      { labelKey: 'tour.s4.classroom', params: { screen: 'classroom' } },
    ],
  },
];

// Canonical hash (with leading '#') for a link, in the scheme main.js reads.
export function tourHash(link, lang) {
  const p = new URLSearchParams();
  p.set('lang', lang === 'ar' ? 'ar' : 'en');
  for (const [k, v] of Object.entries(link.params)) p.set(k, v);
  return '#' + p.toString();
}

export function tourDismissed(storage) {
  try { return !!storage && storage.getItem(TOUR_STORAGE_KEY) === '1'; } catch { return false; }
}

export function dismissTour(storage) {
  try { if (storage) storage.setItem(TOUR_STORAGE_KEY, '1'); return true; } catch { return false; }
}

// Fills {name} placeholders. Unknown names are left as-is so a typo shows up.
export function fill(template, values) {
  return String(template).replace(/\{(\w+)\}/g, (m, k) => (k in values ? String(values[k]) : m));
}

// Years covered by a stored verdict, read from its period blocks.
export function verdictYearSpan(v) {
  const b = (v && v.blocks) || [];
  if (!b.length) return null;
  return { start: b[0].startYear, end: b[b.length - 1].endYear };
}
