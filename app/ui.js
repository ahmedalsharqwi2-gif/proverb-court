// ui.js — pure render functions for the home catalog and the claim screen.
// No fetches, no routing: main.js owns data + state and passes them in.

import { t, placeName, placeIds, getLang, isRTL, formatNumber, formatPct } from './i18n.js';
import { buildExplorePanel } from './explore.js';
import { buildCompareSection } from './compare.js';
import { buildExplorerSection } from './explorer.js';
import { buildSharePanel } from './sharecard.js';
import { buildReadingPanel } from './reading.js';
import { TOUR_STEPS, tourHash, tourDismissed, dismissTour, fill, verdictYearSpan } from './tour.js';

// Per-language proverb text (strict purity: one language only in main view)
const provText = (claim) => (getLang() === 'ar' ? claim.text_ar : claim.text_en);
const provClass = (base) => (getLang() === 'ar' ? base + ' proverb-ar' : base + ' proverb-en');

// Localize digits (and the A.M. token) inside engine-generated labels for AR mode
const EASTERN = '٠١٢٣٤٥٦٧٨٩';
const loc = (s) => {
  if (getLang() !== 'ar') return s;
  return String(s).replace(/[0-9]/g, (d) => EASTERN[+d]).replace(/A\.M\./g, 'قبطي');
};

function el(tag, cls, text) {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text != null) node.textContent = text;
  return node;
}

// ---------- Home ----------

export function renderHome(container, ctx) {
  const { claims, verdicts, state, actions } = ctx;
  container.textContent = '';

  const hero = el('section', 'hero');
  const sealImg = el('img', 'hero-seal');
  sealImg.src = 'seal.svg';
  sealImg.alt = '';
  const strip = el('div', 'hero-evidence');
  const mini = (num, label) => {
    const d = el('div', 'mini-stat');
    d.append(el('span', 'mini-num', num), el('span', 'mini-label', label));
    return d;
  };
  strip.append(
    mini(t('home.statYearsNum'), t('home.statYears')),
    mini(t('home.statSayingsNum'), t('home.statSayings')),
    mini(t('home.statRulingsNum'), t('home.statRulings'))
  );
  hero.append(
    sealImg,
    el('h1', 'hero-title', getLang() === 'ar' ? 'محكمة الأمثال' : 'Proverb Court'),
    el('p', 'hero-sub', t('app.tagline')),
    strip
  );

  const placePicker = el('div', 'place-picker');
  placePicker.append(el('span', 'place-label', t('home.place')));
  const row = el('div', 'place-row');
  for (const pid of placeIds()) {
    const b = el('button', 'place-chip' + (state.place === pid ? ' active' : ''),
      placeName(pid));
    b.type = 'button';
    b.addEventListener('click', () => actions.setPlace(pid));
    row.append(b);
  }
  placePicker.append(row);

  const heading = el('div', 'catalog-head');
  heading.append(
    el('h2', 'section-title', t('home.heading')),
    el('p', 'section-sub', t('home.subheading'))
  );

  const grid = el('div', 'claim-grid');
  for (const claim of claims) {
    grid.append(claimCard(claim, state, actions, claims));
  }
  // Filler card: honest 8th cell explaining how rulings work
  const how = el('article', 'claim-card how-card');
  how.append(el('h3', 'how-title', t('home.howTitle')));
  how.append(el('p', 'how-text', t('home.howText')));
  const howLink = el('a', 'btn btn-gold', t('home.howCta'));
  howLink.href = 'https://github.com/ahmedalsharqwi2-gif/proverb-court/blob/main/METHODOLOGY.md';
  howLink.target = '_blank';
  howLink.rel = 'noopener';
  const howFoot = el('div', 'card-foot');
  howFoot.append(howLink);
  how.append(howFoot);
  grid.append(how);

  const extras = [];
  const why = buildWhyBlock(claims, verdicts);
  if (why) extras.push(why);
  const tour = buildTourBlock(placePicker);
  if (tour) extras.push(tour);
  container.append(hero, ...extras, placePicker, heading, grid);
}

// "Why this matters": the use case, plus one example read from the stored
// verdicts at render time so the numbers can never drift from verdicts.json.
const WHY_KEY = 'C2/C2-a/cairo';
function buildWhyBlock(claims, verdicts) {
  const v = verdicts && verdicts[WHY_KEY];
  const claim = claims.find((c) => c.id === 'C2');
  const interp = claim && (claim.interpretations || []).find((i) => i.id === 'C2-a');
  const span = verdictYearSpan(v);
  const box = el('section', 'why-block');
  box.setAttribute('aria-labelledby', 'why-title');
  const h = el('h2', 'why-title', t('why.title'));
  h.id = 'why-title';
  box.append(h, el('p', 'why-lead', t('why.lead')));
  if (v && claim && interp && span) {
    const ar = getLang() === 'ar';
    box.append(el('p', 'why-example', fill(t('why.example'), {
      saying: ar ? claim.text_ar : claim.text_en,
      interp: ar ? interp.tab_ar : interp.tab_en,
      place: placeName('cairo'),
      from: formatNumber(span.start), to: formatNumber(span.end),
      hits: formatNumber(v.hitYears), n: formatNumber(v.n),
      rate: formatPct(v.hitRate), lo: formatPct(v.lower), hi: formatPct(v.upper),
      verdict: t('verdict.' + v.verdict_key),
    })));
  }
  box.append(el('p', 'why-caveat', t('why.caveat')));
  return box;
}

// Dismissible tour. Collapsed by default; the toggle and the dismiss button
// are real buttons and the steps are an ordered list of real links, so it is
// fully keyboard operable. Expanded state survives re-renders.
let tourOpen = false;
function buildTourBlock(placePicker) {
  const store = typeof localStorage !== 'undefined' ? localStorage : null;
  if (tourDismissed(store)) return null;
  const box = el('section', 'tour-block');
  box.setAttribute('aria-label', t('tour.title'));
  const bar = el('div', 'tour-bar');
  const toggle = el('button', 'btn btn-ghost tour-toggle', t('tour.cta'));
  toggle.type = 'button';
  toggle.setAttribute('aria-expanded', String(tourOpen));
  toggle.setAttribute('aria-controls', 'tour-steps');
  const dismiss = el('button', 'btn btn-ghost tour-dismiss', t('tour.dismiss'));
  dismiss.type = 'button';
  bar.append(toggle, dismiss);

  const list = el('ol', 'tour-steps');
  list.id = 'tour-steps';
  list.hidden = !tourOpen;
  for (const step of TOUR_STEPS) {
    const li = el('li', 'tour-step');
    li.append(el('strong', 'tour-step-title', t(step.titleKey)), el('p', 'tour-step-text', t(step.textKey)));
    if (step.action) {
      const b = el('button', 'btn btn-ghost tour-link', t(step.action.labelKey));
      b.type = 'button';
      b.addEventListener('click', () => {
        placePicker.scrollIntoView({ block: 'center' });
        const chip = placePicker.querySelector('.place-chip');
        if (chip) chip.focus();
      });
      li.append(b);
    }
    for (const link of step.links) {
      const a = el('a', 'btn btn-ghost tour-link', t(link.labelKey));
      a.href = tourHash(link, getLang());
      li.append(a);
    }
    list.append(li);
  }
  toggle.addEventListener('click', () => {
    tourOpen = !tourOpen;
    list.hidden = !tourOpen;
    toggle.setAttribute('aria-expanded', String(tourOpen));
  });
  dismiss.addEventListener('click', () => {
    dismissTour(store);
    box.remove();
    const chip = placePicker.querySelector('.place-chip');
    if (chip) chip.focus();
  });
  box.append(bar, list);
  return box;
}

function docketNo(claims, claim) {
  if (getLang() !== 'ar') return claim.id;
  const idx = claims.findIndex(c => c.id === claim.id);
  return formatNumber(idx + 1);
}

function claimCard(claim, state, actions, claims) {
  const card = el('article', 'claim-card');
  card.dataset.claimId = claim.id;

  const no = el('span', 'claim-no', t('claim.claimNo') + ' ' + docketNo(claims, claim));
  const prov = el('p', provClass(''), provText(claim));

  const foot = el('div', 'card-foot');
  const open = el('button', 'btn btn-gold', t('home.open'));
  open.type = 'button';
  open.addEventListener('click', () => actions.openClaim(claim.id));
  foot.append(open);

  card.append(no, prov, foot);
  // The inner button is the single keyboard/screen-reader control (no nested interactive
  // roles); the whole card stays clickable for mouse and touch.
  open.setAttribute('aria-label', t('home.open') + ': ' + provText(claim));
  card.addEventListener('click', () => actions.openClaim(claim.id));
  return card;
}

// ---------- Claim screen ----------

export function renderClaim(container, ctx) {
  const { claim, verdicts, state, actions } = ctx;
  container.textContent = '';

  const back = el('button', 'btn btn-ghost back-btn', t('claim.back'));
  back.type = 'button';
  back.addEventListener('click', actions.back);

  const head = el('header', 'claim-head');
  head.append(el('span', 'claim-no', t('claim.claimNo') + ' ' + docketNo(ctx.claims, claim)));
  head.append(el('h1', provClass('proverb-lg'), provText(claim)));

  if (claim.source && claim.source.short) {
    head.append(el('p', 'source-short', t('claim.source') + ': ' + (getLang() === 'ar' && claim.source.short_ar ? claim.source.short_ar : claim.source.short)));
  }
  const src = el('details', 'source-box');
  const srcSummary = el('summary');
  srcSummary.append(el('span', 'source-label', t('claim.source')),
    el('span', 'source-hint', t('claim.sourceHint')));
  const citation = claim.source
    ? (getLang() === 'ar' && claim.source.citation_ar ? claim.source.citation_ar : claim.source.citation)
    : '';
  src.append(srcSummary, el('p', null, citation));
  // Original wording + transliteration live here only (purity: not in main view)
  // English-origin sayings (G*, UK*): the original IS the English wording, in
  // both languages. Egyptian sayings (C*): the original is the Arabic wording.
  const englishOrigin = !/^C/.test(claim.id);
  const origText = englishOrigin ? claim.text_en : (getLang() === 'ar' ? claim.text_en : claim.text_ar);
  if (origText) src.append(el('p', 'source-orig', origText));
  if (claim.translit && !englishOrigin) src.append(el('p', 'proverb-translit', claim.translit));

  // Place picker (compact) — restricted to the claim's own places
  const claimPlaces = claim.places || placeIds();
  const effPlace = claimPlaces.includes(state.place) ? state.place : claimPlaces[0];
  const placeRow = el('div', 'place-picker compact');
  placeRow.append(el('span', 'place-label', t('claim.place')));
  const row = el('div', 'place-row');
  for (const pid of claimPlaces) {
    const b = el('button', 'place-chip' + (effPlace === pid ? ' active' : ''),
      placeName(pid));
    b.type = 'button';
    b.addEventListener('click', () => actions.setPlace(pid));
    row.append(b);
  }
  placeRow.append(row);

  container.append(back, head, placeRow, src);

  // Interpretation selector + definition
  const interps = claim.interpretations || [];
  let interp = interps.find(i => i.id === state.interp) || interps[0] || null;

  if (interps.length > 1) {
    const tabs = el('div', 'interp-tabs');
    for (const i of interps) {
      const b = el('button',
        'interp-tab' + (i.id === interp.id ? ' active' : ''),
        (getLang() === 'ar' && i.tab_ar ? i.tab_ar : (i.tab_en || i.id.replace(claim.id + '-', ''))));
      b.type = 'button';
      b.addEventListener('click', () => actions.setInterp(i.id));
      tabs.append(b);
    }
    container.append(tabs);
  }

  const defBox = el('section', 'definition-box');
  defBox.append(el('h2', 'box-title', t('claim.definition')));
  if (interp) defBox.append(el('p', 'definition-text',
    getLang() === 'ar' ? interp.label_ar : interp.label_en));
  if (interp && interp.proxy) {
    const badge = el('span', 'badge badge-proxy', t('claim.proxy'));
    defBox.append(badge);
    defBox.append(el('p', 'proxy-note',
      t('claim.proxyNote') + (getLang() === 'ar' ? (interp.proxy_note_ar || interp.proxy_note || '') : interp.proxy_note)));
  }

  // Not-testable claims (R6): reason card, no numbers, no bet
  if (claim.testability === 'not_testable') {
    const nt = el('section', 'verdict-panel revealed');
    nt.append(el('h2', 'box-title', t('verdict.title')));
    const stamp = el('div', 'stamp v-not_testable');
    stamp.setAttribute('aria-hidden', 'true');
    const ring = el('div', 'stamp-ring');
    ring.append(el('span', 'stamp-word', t('stamp.not_testable')), el('span', 'stamp-sub', t('stamp.app')));
    stamp.append(ring);
    nt.append(stamp);
    nt.append(el('p', 'verdict-word', t('verdict.not_testable')));
    const reason = claim.not_testable_reason;
    nt.append(el('p', 'nt-reason', reason ? (getLang() === 'ar' ? reason.ar : reason.en) : ''));
    if (interp) container.append(defBox);
    container.append(nt);
    return;
  }

  const vkey = `${claim.id}/${interp.id}/${effPlace}`;
  const v = verdicts[vkey];

  container.append(defBox);

  // Prediction gate (R0)
  const bet = sessionStorage.getItem('bet:' + vkey);
  const gate = el('section', 'predict-gate');
  gate.append(el('h2', 'box-title', t('claim.predict.title')));
  gate.append(el('p', 'gate-text', t('claim.predict.text')));

  const betRow = el('div', 'bet-row');
  const bTrue = el('button', 'btn btn-bet bet-true', t('claim.predict.true'));
  bTrue.type = 'button';
  const bFalse = el('button', 'btn btn-bet bet-false', t('claim.predict.false'));
  bFalse.type = 'button';
  bTrue.addEventListener('click', () => actions.placeBet(vkey, 'true'));
  bFalse.addEventListener('click', () => actions.placeBet(vkey, 'false'));
  betRow.append(bTrue, bFalse);
  gate.append(betRow, el('p', 'gate-note', t('claim.predict.note')));
  container.append(gate);

  // Verdict area — hidden until a bet exists for claim+interp+place
  const verdictPanel = el('section', 'verdict-panel');
  if (bet && v) {
    verdictPanel.classList.add('revealed');
    renderVerdict(verdictPanel, { claim, interp, v, bet, place: effPlace });
    gate.classList.add('answered');
    bTrue.disabled = bTrue.classList.toggle('chosen', bet === 'true');
    bFalse.disabled = bFalse.classList.toggle('chosen', bet === 'false');
  } else {
    verdictPanel.hidden = true;
  }
  container.append(verdictPanel);

  // Geographic comparison (Muse P1 spec §1): sealed until the bet, then all
  // city verdicts reveal together. Bet state is never re-asked on switch.
  const cmp = buildCompareSection(claim, interp, effPlace, verdicts, bet);
  if (cmp) container.append(cmp);

  // Evidence Explorer (Muse P1 spec §2) — only after the bet, same no-leak
  // rule as the playground: the exhibits reveal the verdict's numbers.
  if (bet && v) {
    const expl = buildExplorerSection({ claim, interp, place: effPlace, v });
    if (expl) container.append(expl);
  }

  // Shareable verdict cards (Muse P1 spec §3) — only after bet + reveal.
  if (bet && v) {
    const share = buildSharePanel({ claim, interp, place: effPlace, v, bet, claimIndex: ctx.claims.findIndex((x) => x.id === claim.id) + 1, t });
    if (share) container.append(share);
  }

  // Exploratory thresholds playground (R8/R15) — only after the bet is
  // placed, so it never leaks the verdict direction; never touches the
  // frozen verdict panel above.
  if (bet && v) {
    const exploreBox = buildExplorePanel(claim, interp, effPlace);
    if (exploreBox) container.append(exploreBox);
  }
}

// ---------- Verdict ----------

function renderVerdict(panel, { claim, interp, v, bet, place }) {
  panel.textContent = '';
  panel.append(el('h2', 'box-title', t('verdict.title')));

  const stamp = el('div', `stamp v-${v.verdict_key}`);
  stamp.setAttribute('aria-hidden', 'true');
  const ring = el('div', 'stamp-ring');
  ring.append(el('span', 'stamp-word', t('stamp.' + v.verdict_key)), el('span', 'stamp-sub', t('stamp.app')));
  stamp.append(ring);
  panel.append(stamp);

  panel.append(el('p', 'verdict-word', t('verdict.' + v.verdict_key)));

  // Bet-agreement banner
  const banner = betBanner(v, bet);
  panel.append(banner);
  if (banner.classList.contains('agree')) {
    panel.append(el('p', 'called-it-chip', t('banner.calledIt')));
  }

  // Stat row — shape depends on the metric kind
  const stats = el('div', 'stat-row');
  stats.dataset.v = v.verdict_key;
  const stat = (value, label, cls) => {
    const d = el('div', 'stat' + (cls ? ' ' + cls : ''));
    d.append(el('span', 'stat-value', value));
    d.append(el('span', 'stat-label', label));
    stats.append(d);
  };

  if (v.kind === 'conditional') {
    // G1-style: conditional rate vs base rate, CI of the difference
    stat(formatPct(v.conditional_rate, 0), t('verdict.stat.condRate'), 'stat-big');
    stat(formatNumber(v.n), t('verdict.stat.condN'));
    stat(formatPct(v.base_rate), t('verdict.stat.baseRate'));
  } else if (v.kind === 'conditional_share') {
    // UK1-style: mean share in trigger years vs other years, Welch CI
    stat(formatPct(v.trigger_mean_share), t('verdict.stat.triggerShare'), 'stat-big');
    stat(formatNumber(v.cond_n), t('verdict.stat.condCount'));
    stat(formatPct(v.nontrigger_mean_share), t('verdict.stat.nonTriggerShare'));
  } else if (v.kind === 'tercile_conditional') {
    // UK2-style: P(outcome | condition) with Wilson CI vs 1/3
    stat(formatPct(v.p_lamb_given_lion, 0), t('verdict.stat.pLamb'), 'stat-big');
    stat(formatNumber(v.lion_lamb_hits) + ' ' + t('units.of') + ' ' + formatNumber(v.lion_n), t('verdict.stat.condCount'));
    stat(formatPct(v.chance_baseline), t('verdict.chance'));
  } else {
    stat(formatPct(v.hitRate, 0), t('verdict.hitRate'), 'stat-big');
    stat(formatNumber(v.n), t('verdict.n'));
    stat(formatNumber(v.hitYears) + ' ' + t('units.of') + ' ' + formatNumber(v.n), t('verdict.hitYears'));
    stat(formatPct(v.chance_baseline), t('verdict.chance'));
  }

  panel.append(stats);

  // Visual range bar: interval band + reference marker + observed point
  const rb = rangeBarFor(v);
  if (rb) panel.append(rb);

  // Kind-specific explanation line (matches the frozen test criterion)
  const explClass = v.verdict_key === 'supported' ? 'ok' : (v.verdict_key === 'not_supported' ? 'bad' : 'warn');
  panel.append(el('p', 'interval-check ' + explClass, explainVerdict(interp, v)));

  // Period blocks (R9) — only when the metric produced them
  if (v.blocks) {
  const blocksWrap = el('div', 'blocks');
  blocksWrap.append(el('h3', 'blocks-title', t('verdict.blocks')));
  const blockRow = el('div', 'block-row');
  for (const b of v.blocks) {
    const card = el('div', 'block-card');
    card.append(el('span', 'block-label', loc(b.label)));
    card.append(el('span', 'block-rate', formatPct(b.hitRate, 0)));
    card.append(el('span', 'block-ci',
      loc(`[${formatPct(b.lower)}, ${formatPct(b.upper)}] · n=${formatNumber(b.n)}`)));
    blockRow.append(card);
  }
  blocksWrap.append(blockRow);
  blocksWrap.append(el('p', 'blocks-note', t('verdict.blocksNote')));
  panel.append(blocksWrap);
  }

  // Plain-language reading (spec 1.5)
  panel.append(buildReadingPanel({ claim, interp, v, place }));

  // Caveat (R13/R16)
  panel.append(el('p', 'caveat', t('verdict.caveat')));
}

// ---------- verdict explanation + range bar ----------

function fillTpl(key, map) {
  return Object.entries(map).reduce((s, [k, val]) => s.replaceAll('{' + k + '}', val), t(key));
}

function explainVerdict(interp, v) {
  const P = formatPct, N = formatNumber;
  const ci = { lo: P(v.lower), hi: P(v.upper) };
  if (v.kind === 'conditional') {
    const map = { condN: N(v.n), condRate: P(v.conditional_rate, 0), base: P(v.base_rate), lo: P(v.diff_lower), hi: P(v.diff_upper) };
    const key = v.verdict_key === 'supported' ? 'verdict.ex.condPass'
      : v.verdict_key === 'not_supported' ? 'verdict.ex.condFail' : 'verdict.ex.condInc';
    return fillTpl(key, map);
  }
  if (v.kind === 'conditional_share') {
    const map = { condN: N(v.cond_n), tShare: P(v.trigger_mean_share), nShare: P(v.nontrigger_mean_share), lo: P(v.welch_lower), hi: P(v.welch_upper) };
    const key = v.verdict_key === 'supported' ? 'verdict.ex.sharePass'
      : v.verdict_key === 'not_supported' ? 'verdict.ex.shareFail' : 'verdict.ex.shareInc';
    return fillTpl(key, map);
  }
  if (v.kind === 'tercile_conditional') {
    const map = { lionN: N(v.lion_n), hits: N(v.lion_lamb_hits), rate: P(v.p_lamb_given_lion, 0), lo: ci.lo, hi: ci.hi };
    const key = v.verdict_key === 'supported' ? 'verdict.ex.tercPass'
      : v.verdict_key === 'not_supported' ? 'verdict.ex.tercFail' : 'verdict.ex.tercInc';
    return fillTpl(key, map);
  }
  const lift = v.chance_baseline ? v.hitRate / v.chance_baseline : null;
  const map = {
    rate: P(v.hitRate, 0), n: N(v.n), lo: ci.lo, hi: ci.hi,
    chance: P(v.chance_baseline),
    lift: lift != null ? N(Math.round(lift * 10) / 10) : '',
  };
  const isRank = interp && interp.comparison && interp.comparison.type === 'rank';
  if (isRank) {
    const key = v.verdict_key === 'supported' ? 'verdict.ex.rankPass'
      : (lift != null && lift >= 1 ? 'verdict.ex.rankFailAbove' : 'verdict.ex.rankFailBelow');
    return fillTpl(key, map);
  }
  return fillTpl(v.verdict_key === 'supported' ? 'verdict.ex.propPass' : 'verdict.ex.propFail', map);
}

function rangeBarFor(v) {
  let lo, hi, point, mark, min, max, markLabel;
  if (v.kind === 'conditional') {
    lo = v.diff_lower; hi = v.diff_upper;
    point = v.conditional_rate - v.base_rate; mark = 0; markLabel = t('verdict.ex.zeroMark');
    const m = Math.max(Math.abs(lo), Math.abs(hi), 0.02) * 1.2;
    min = -m; max = m;
  } else if (v.kind === 'conditional_share') {
    lo = v.welch_lower; hi = v.welch_upper;
    point = v.trigger_mean_share - v.nontrigger_mean_share; mark = 0; markLabel = t('verdict.ex.zeroMark');
    const m = Math.max(Math.abs(lo), Math.abs(hi), 0.02) * 1.2;
    min = -m; max = m;
  } else if (v.kind === 'tercile_conditional') {
    lo = v.lower; hi = v.upper; point = v.p_lamb_given_lion;
    mark = v.chance_baseline; markLabel = t('verdict.ex.chanceMark');
    min = 0; max = Math.min(1, Math.max(hi, mark, point) * 1.25);
  } else if (Number.isFinite(v.hitRate)) {
    lo = v.lower; hi = v.upper; point = v.hitRate;
    mark = v.chance_baseline; markLabel = t('verdict.ex.chanceMark');
    min = 0; max = Math.min(1, Math.max(hi, mark, point) * 1.25);
  } else {
    return null;
  }
  const span = max - min;
  const x = (val) => Math.max(0, Math.min(100, ((val - min) / span) * 100));
  const bar = el('div', 'range-bar v-' + v.verdict_key);
  bar.dir = 'ltr';
  bar.setAttribute('role', 'img');
  const band = el('span', 'rb-band');
  band.style.left = x(lo) + '%';
  band.style.width = Math.max(1.5, x(hi) - x(lo)) + '%';
  const mk = el('span', 'rb-mark');
  mk.style.left = x(mark) + '%';
  const pt = el('span', 'rb-point');
  pt.style.left = x(point) + '%';
  bar.append(band, mk, pt);
  bar.setAttribute('aria-label',
    `[${formatPct(lo)} – ${formatPct(hi)}] ${t('verdict.ex.ivl')} · ${markLabel} ${formatPct(mark)} · ${t('verdict.ex.observed')} ${formatPct(point)}`);
  const cap = el('p', 'range-caption',
    `[${formatPct(lo)} – ${formatPct(hi)}] ${t('verdict.ex.ivl')} · ${markLabel} ${formatPct(mark)} · ${t('verdict.ex.observed')} ${formatPct(point)}`);
  const wrap = el('div', 'range-wrap');
  wrap.append(bar, cap);
  return wrap;
}

function betBanner(v, bet) {
  const banner = el('p', 'bet-banner');
  const dataSaysKey = v.verdict_key === 'supported' ? 'true'
    : v.verdict_key === 'not_supported' ? 'false'
    : v.verdict_key === 'inconclusive' ? 'inconclusive'
    : 'partial';

  const you = el('strong', null, t('banner.' + bet));
  const data = el('strong', 'data-' + dataSaysKey, t('banner.' + dataSaysKey));
  const first = el('span', null, t('banner.youPredicted') + ' ');
  const mid = el('span', null, ' — ' + t('banner.dataSays') + ' ');

  banner.append(first, you, mid, data);

  const agrees = (bet === 'true' && dataSaysKey === 'true') ||
                 (bet === 'false' && dataSaysKey === 'false');
  const outcome = agrees ? 'agree' :
    (dataSaysKey === 'partial' || dataSaysKey === 'inconclusive' ? 'partialNeutral' : 'disagree');
  banner.classList.add(outcome);
  banner.append(el('span', 'banner-outcome', t('banner.' + outcome)));
  return banner;
}
