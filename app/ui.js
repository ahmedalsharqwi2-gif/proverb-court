// ui.js — pure render functions for the home catalog and the claim screen.
// No fetches, no routing: main.js owns data + state and passes them in.

import { t, placeName, placeIds, getLang } from './i18n.js';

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
  hero.append(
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
    grid.append(claimCard(claim, state, actions));
  }

  container.append(hero, placePicker, heading, grid);
}

function claimCard(claim, state, actions) {
  const card = el('article', 'claim-card');
  card.dataset.claimId = claim.id;

  const no = el('span', 'claim-no', t('claim.claimNo') + ' ' + claim.id);
  const ar = el('p', 'proverb-ar', claim.text_ar);
  const en = el('p', 'proverb-en', claim.text_en);

  const foot = el('div', 'card-foot');
  const open = el('button', 'btn btn-gold', t('home.open'));
  open.type = 'button';
  open.addEventListener('click', () => actions.openClaim(claim.id));
  foot.append(open);

  card.append(no, ar, en, foot);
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
  head.append(el('span', 'claim-no', t('claim.claimNo') + ' ' + claim.id));
  head.append(el('p', 'proverb-ar proverb-ar-lg', claim.text_ar));
  if (claim.translit) head.append(el('p', 'proverb-translit', claim.translit));
  head.append(el('p', 'proverb-en', claim.text_en));

  if (claim.source && claim.source.short) {
    head.append(el('p', 'source-short', t('claim.source') + ': ' + (getLang() === 'ar' && claim.source.short_ar ? claim.source.short_ar : claim.source.short)));
  }
  const src = el('details', 'source-box');
  const srcSummary = el('summary', null, t('claim.source'));
  src.append(srcSummary, el('p', null, claim.source ? claim.source.citation : ''));

  // Place picker (compact)
  const placeRow = el('div', 'place-picker compact');
  placeRow.append(el('span', 'place-label', t('claim.place')));
  const row = el('div', 'place-row');
  for (const pid of placeIds()) {
    const b = el('button', 'place-chip' + (state.place === pid ? ' active' : ''),
      placeName(pid));
    b.type = 'button';
    b.addEventListener('click', () => actions.setPlace(pid));
    row.append(b);
  }
  placeRow.append(row);

  container.append(back, head, placeRow, src);

  // Interpretation selector + definition
  const interps = claim.interpretations;
  let interp = interps.find(i => i.id === state.interp) || interps[0];

  if (interps.length > 1) {
    const tabs = el('div', 'interp-tabs');
    for (const i of interps) {
      const b = el('button',
        'interp-tab' + (i.id === interp.id ? ' active' : ''),
        i.id.replace(claim.id + '-', ''));
      b.type = 'button';
      b.addEventListener('click', () => actions.setInterp(i.id));
      tabs.append(b);
    }
    container.append(tabs);
  }

  const defBox = el('section', 'definition-box');
  defBox.append(el('h3', 'box-title', t('claim.definition')));
  defBox.append(el('p', 'definition-text',
    getLang() === 'ar' ? interp.label_ar : interp.label_en));
  if (interp.proxy) {
    const badge = el('span', 'badge badge-proxy', t('claim.proxy'));
    defBox.append(badge);
    defBox.append(el('p', 'proxy-note',
      t('claim.proxyNote') + (getLang() === 'ar' ? (interp.proxy_note_ar || interp.proxy_note || '') : interp.proxy_note)));
  }

  const vkey = `${claim.id}/${interp.id}/${state.place}`;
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
    renderVerdict(verdictPanel, { claim, interp, v, bet, place: state.place });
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

  // Stat row
  const stats = el('div', 'stat-row');
  const bigStat = el('div', 'stat stat-big');
  bigStat.append(el('span', 'stat-value', pct(v.hitRate, 0)));
  bigStat.append(el('span', 'stat-label', t('verdict.hitRate')));
  stats.append(bigStat);

  const statN = el('div', 'stat');
  statN.append(el('span', 'stat-value', String(v.n)));
  statN.append(el('span', 'stat-label', t('verdict.n')));
  stats.append(statN);

  const statHit = el('div', 'stat');
  statHit.append(el('span', 'stat-value',
    v.hitYears + ' / ' + v.n));
  statHit.append(el('span', 'stat-label', t('verdict.hitYears')));
  stats.append(statHit);

  const statChance = el('div', 'stat');
  statChance.append(el('span', 'stat-value', pct(v.chance_baseline)));
  statChance.append(el('span', 'stat-label', t('verdict.chance')));
  stats.append(statChance);

  const statCI = el('div', 'stat stat-wide');
  statCI.append(el('span', 'stat-value', `[${pct(v.lower)}, ${pct(v.upper)}]`));
  statCI.append(el('span', 'stat-label', t('verdict.interval')));
  stats.append(statCI);

  panel.append(stats);

  // Interval-vs-chance line
  const intervalKey = (v.lower > v.chance_baseline) ? 'above' : 'straddle';
  panel.append(el('p', 'interval-check ' + (intervalKey === 'above' ? 'ok' : 'warn'),
    t('verdict.interval' + (intervalKey === 'above' ? 'Above' : 'Straddle'))));

  // Period blocks (R9)
  const blocksWrap = el('div', 'blocks');
  blocksWrap.append(el('h4', 'blocks-title', t('verdict.blocks')));
  const blockRow = el('div', 'block-row');
  for (const b of v.blocks) {
    const card = el('div', 'block-card');
    card.append(el('span', 'block-label', b.label));
    card.append(el('span', 'block-rate', pct(b.hitRate, 0)));
    card.append(el('span', 'block-ci',
      `[${pct(b.lower)}, ${pct(b.upper)}] · n=${b.n}`));
    blockRow.append(card);
  }
  blocksWrap.append(blockRow);
  blocksWrap.append(el('p', 'blocks-note', t('verdict.blocksNote')));
  panel.append(blocksWrap);

  // Caveat (R13/R16)
  panel.append(el('p', 'caveat', t('verdict.caveat')));
}

function betBanner(v, bet) {
  const banner = el('p', 'bet-banner');
  const dataSaysKey = v.verdict_key === 'supported' ? 'true'
    : v.verdict_key === 'not_supported' ? 'false'
    : 'partial';

  const you = el('strong', null, t('banner.' + bet));
  const data = el('strong', 'data-' + dataSaysKey, t('banner.' + dataSaysKey));
  const first = el('span', null, t('banner.youPredicted') + ' ');
  const mid = el('span', null, ' — ' + t('banner.dataSays') + ' ');

  banner.append(first, you, mid, data);

  const agrees = (bet === 'true' && dataSaysKey === 'true') ||
                 (bet === 'false' && dataSaysKey === 'false');
  const outcome = agrees ? 'agree' :
    (dataSaysKey === 'partial' ? 'partialNeutral' : 'disagree');
  banner.classList.add(outcome);
  banner.append(el('span', 'banner-outcome', t('banner.' + outcome)));
  return banner;
}
