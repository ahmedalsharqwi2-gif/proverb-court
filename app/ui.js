// ui.js — pure render functions for the home catalog and the claim screen.
// No fetches, no routing: main.js owns data + state and passes them in.

import { t, placeName, placeIds, getLang, isRTL, formatNumber, formatPct } from './i18n.js';

// Per-language proverb text (strict purity: one language only in main view)
const provText = (claim) => (getLang() === 'ar' ? claim.text_ar : claim.text_en);
const provClass = (base) => (getLang() === 'ar' ? base + ' proverb-ar' : base + ' proverb-en');

// Localize digits (and the A.M. token) inside engine-generated labels for AR mode
const EASTERN = '٠١٢٣٤٥٦٧٨٩';
const loc = (s) => {
  if (getLang() !== 'ar') return s;
  return String(s).replace(/[0-9]/g, (d) => EASTERN[+d]).replace(/A\.M\./g, 'قبطي');
};

const pct = (x, digits = 1) =>
  (x * 100).toFixed(digits).replace(/\.0$/, '') + '%';

function el(tag, cls, text) {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text != null) node.textContent = text;
  return node;
}

// ---------- Home ----------

export function renderHome(container, ctx) {
  const { claims, state, actions } = ctx;
  container.textContent = '';

  const hero = el('section', 'hero');
  const sealImg = el('img', 'hero-seal');
  sealImg.src = 'seal.svg';
  sealImg.alt = '';
  hero.append(
    sealImg,
    el('h1', 'hero-title', getLang() === 'ar' ? 'محكمة الأمثال' : 'Proverb Court'),
    el('p', 'hero-sub', t('app.tagline'))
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

  container.append(hero, placePicker, heading, grid);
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
  card.addEventListener('click', () => actions.openClaim(claim.id));
  card.setAttribute('role', 'button');
  card.tabIndex = 0;
  card.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); actions.openClaim(claim.id); }
  });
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
  head.append(el('p', provClass('proverb-lg'), provText(claim)));

  if (claim.source && claim.source.short) {
    head.append(el('p', 'source-short', t('claim.source') + ': ' + (getLang() === 'ar' && claim.source.short_ar ? claim.source.short_ar : claim.source.short)));
  }
  const src = el('details', 'source-box');
  const srcSummary = el('summary', null, t('claim.source'));
  src.append(srcSummary, el('p', null, claim.source ? claim.source.citation : ''));
  // Original wording + transliteration live here only (purity: not in main view)
  const origText = getLang() === 'ar' ? claim.text_en : claim.text_ar;
  if (origText) src.append(el('p', 'source-orig', origText));
  if (claim.translit) src.append(el('p', 'proverb-translit', claim.translit));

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
  defBox.append(el('h3', 'box-title', t('claim.definition')));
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
    nt.append(el('h3', 'box-title', t('verdict.title')));
    const stamp = el('div', 'stamp v-not_testable');
    stamp.setAttribute('aria-hidden', 'true');
    const ring = el('div', 'stamp-ring');
    ring.append(el('span', 'stamp-word', t('stamp.not_testable')));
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
  gate.append(el('h3', 'box-title', t('claim.predict.title')));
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
}

// ---------- Verdict ----------

function renderVerdict(panel, { interp, v, bet }) {
  panel.textContent = '';
  panel.append(el('h3', 'box-title', t('verdict.title')));

  const stamp = el('div', `stamp v-${v.verdict_key}`);
  stamp.setAttribute('aria-hidden', 'true');
  const ring = el('div', 'stamp-ring');
  ring.append(el('span', 'stamp-word', t('stamp.' + v.verdict_key)));
  stamp.append(ring);
  panel.append(stamp);

  panel.append(el('p', 'verdict-word', t('verdict.' + v.verdict_key)));

  // Bet-agreement banner
  const banner = betBanner(v, bet);
  panel.append(banner);

  // Stat row — shape depends on the metric kind
  const stats = el('div', 'stat-row');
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
    stat(`[${formatPct(v.diff_lower)}, ${formatPct(v.diff_upper)}]`, t('verdict.stat.diffCI'), 'stat-wide');
  } else if (v.kind === 'conditional_share') {
    // UK1-style: mean share in trigger years vs other years, Welch CI
    stat(formatPct(v.trigger_mean_share), t('verdict.stat.triggerShare'), 'stat-big');
    stat(formatNumber(v.cond_n), t('verdict.stat.condCount'));
    stat(formatPct(v.nontrigger_mean_share), t('verdict.stat.nonTriggerShare'));
    stat(`[${formatPct(v.welch_lower)}, ${formatPct(v.welch_upper)}]`, t('verdict.stat.diffCI'), 'stat-wide');
  } else if (v.kind === 'tercile_conditional') {
    // UK2-style: P(outcome | condition) with Wilson CI vs 1/3
    stat(formatPct(v.p_lamb_given_lion, 0), t('verdict.stat.pLamb'), 'stat-big');
    stat(formatNumber(v.lion_lamb_hits) + ' / ' + formatNumber(v.lion_n), t('verdict.stat.condCount'));
    stat(formatPct(v.chance_baseline), t('verdict.chance'));
    stat(`[${formatPct(v.lower)}, ${formatPct(v.upper)}]`, t('verdict.interval'), 'stat-wide');
  } else {
    stat(formatPct(v.hitRate, 0), t('verdict.hitRate'), 'stat-big');
    stat(formatNumber(v.n), t('verdict.n'));
    stat(formatNumber(v.hitYears) + ' / ' + formatNumber(v.n), t('verdict.hitYears'));
    stat(formatPct(v.chance_baseline), t('verdict.chance'));
    stat(`[${formatPct(v.lower)}, ${formatPct(v.upper)}]`, t('verdict.interval'), 'stat-wide');
  }

  panel.append(stats);

  // Interval-vs-chance line
  const intervalKey = (v.lower > v.chance_baseline) ? 'above' : 'straddle';
  panel.append(el('p', 'interval-check ' + (intervalKey === 'above' ? 'ok' : 'warn'),
    t('verdict.interval' + (intervalKey === 'above' ? 'Above' : 'Straddle'))));

  // Period blocks (R9) — only when the metric produced them
  if (v.blocks) {
  const blocksWrap = el('div', 'blocks');
  blocksWrap.append(el('h4', 'blocks-title', t('verdict.blocks')));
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

  // Caveat (R13/R16)
  panel.append(el('p', 'caveat', t('verdict.caveat')));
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
