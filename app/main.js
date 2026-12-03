// main.js — bootstrap: fetch claims + verdicts, own the app state, render via ui.js.

import { t, setLang, getLang, applyDocumentLang, onLangChange, placeIds } from './i18n.js';
import { renderHome, renderClaim } from './ui.js';
import { renderLab, setLabFromParams, labParams } from './lab.js';
import { renderChallenge, setChallengeCases, challengeCases } from './challenge.js';
import { renderClassroom, classroomParams, setClassroomFromParams } from './classroom.js';
import { renderCalendar, calendarParams, setCalendarFromParams } from './calendar.js';
import { renderFrance, setFrData } from './france.js';
import { renderAtlas, setAtlasData, setAtlasFromParams, atlasParams } from './atlas.js';
import './ar_overrides.js';
import { normalizeHash } from './route.js';

const state = {
  lang: getLang(),
  place: 'cairo',        // default place
  screen: 'cases',       // screen id (see SCREENS in readHash)
  claimId: null,         // null → home screen
  interp: null,          // interpretation id within current claim
};

let claims = [];         // parsed claims/*.json
let verdicts = {};       // parsed app/verdicts.json

// Deterministic capture mode: ?noanim disables all animation/transition so
// screenshots land on the settled frame.
if (new URLSearchParams(location.search).has('noanim')) {
  document.documentElement.classList.add('noanim');
}

// ---------- data loading (one-time, cached) ----------

async function fetchJSON(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`fetch ${url} → ${res.status}`);
  return res.json();
}

const CLAIM_IDS = ['C3', 'C1', 'C2', 'C6', 'G1', 'UK1', 'UK2'];  // C3 first: lead case in the list, the default claim and the default share card

async function loadData() {
  const [loaded, v, fr] = await Promise.all([
    Promise.all(CLAIM_IDS.map((id) => fetchJSON(`../claims/${id}.json`))),
    fetchJSON('verdicts.json'),
    fetchJSON('fr_results.json'),
  ]);
  setFrData(fr);
  claims = loaded;
  // The stored G1 verdict predates the `kind` tag the engine emits; derive it
  // for display only (verdicts.json stays byte-identical to the frozen run).
  for (const e of Object.values(v)) {
    if (e && !e.kind && e.diff_lower != null && e.base_n != null && e.conditional_rate != null) e.kind = 'conditional';
  }
  verdicts = v;
  setAtlasData(v, fr, loaded);
}

// ---------- URL hash state (shareable deep links) ----------

function readHash() {
  const h = new URLSearchParams(normalizeHash(location.hash, CLAIM_IDS));
  const lg = h.get('lang');
  if (lg === 'en' || lg === 'ar') setLang(lg);
  if (h.get('screen') === 'lab') { state.screen = 'lab'; setLabFromParams(h); }
  if (h.get('screen') === 'challenge') { state.screen = 'challenge'; setChallengeCases((h.get('cases') || '').split(',')); }
  if (h.get('screen') === 'classroom') { state.screen = 'classroom'; setClassroomFromParams(h); }
  if (h.get('screen') === 'france') state.screen = 'france';
  if (h.get('screen') === 'atlas') { state.screen = 'atlas'; setAtlasFromParams(h); }
  if (h.get('screen') === 'calendar') { state.screen = 'calendar'; setCalendarFromParams(h); }
  const cid = h.get('claim');
  if (cid && CLAIM_IDS.includes(cid)) {
    state.claimId = cid;
    const c = claims.find(x => x.id === cid);
    const iid = h.get('interp');
    const ci = c.interpretations || [];
    state.interp = (iid && ci.some(i => i.id === iid)) ? iid : (ci[0] ? ci[0].id : null);
    const pl = h.get('place');
    if (pl && placeIds().includes(pl)) state.place = pl;
    const bet = h.get('bet');
    if (state.interp && (bet === 'true' || bet === 'false')) {
      const places = c.places || placeIds();
      const effPlace = places.includes(state.place) ? state.place : places[0];
      sessionStorage.setItem('bet:' + `${cid}/${state.interp}/${effPlace}`, bet);
    }
  }
}

function writeHash() {
  const p = new URLSearchParams();
  p.set('lang', getLang());
  if (state.screen === 'lab') {
    p.set('screen', 'lab');
    for (const [k, v] of labParams()) p.set(k, v);
  } else if (state.screen === 'challenge') {
    p.set('screen', 'challenge');
    if (challengeCases().length) p.set('cases', challengeCases().join(','));
  } else if (state.screen === 'classroom') {
    p.set('screen', 'classroom');
    for (const [k, v] of classroomParams()) p.set(k, v);
  } else if (state.screen === 'atlas') {
    p.set('screen', 'atlas');
    for (const [k, v] of atlasParams()) p.set(k, v);
  } else if (state.screen === 'france') {
    p.set('screen', 'france');
  } else if (state.screen === 'calendar') {
    p.set('screen', 'calendar');
    for (const [k, v] of calendarParams()) p.set(k, v);
  } else if (state.claimId) {
    p.set('claim', state.claimId);
    if (state.interp) p.set('interp', state.interp);
    p.set('place', state.place);
  }
  const qs = p.toString();
  history.replaceState(null, '', location.pathname + location.search + (qs ? '#' + qs : ''));
}

// ---------- rendering ----------

function homeEl()   { return document.getElementById('screen-home'); }
function claimEl()  { return document.getElementById('screen-claim'); }
function labEl()    { return document.getElementById('screen-lab'); }
function calEl()    { return document.getElementById('screen-calendar'); }
function chEl()     { return document.getElementById('screen-challenge'); }
function clEl()     { return document.getElementById('screen-classroom'); }
function atEl()     { return document.getElementById('screen-atlas'); }
function frEl()     { return document.getElementById('screen-france'); }

function rerender() {
  const other = state.screen === 'lab' || state.screen === 'calendar' || state.screen === 'challenge' || state.screen === 'classroom' || state.screen === 'france' || state.screen === 'atlas';
  const claim = other ? null : claims.find(c => c.id === state.claimId);
  document.body.dataset.screen = state.screen === 'lab' ? 'lab' : (state.screen === 'calendar' ? 'calendar' : (state.screen === 'challenge' ? 'challenge' : (state.screen === 'classroom' ? 'classroom' : (claim ? 'claim' : 'home'))));
  labEl().hidden = state.screen !== 'lab';
  calEl().hidden = state.screen !== 'calendar';
  chEl().hidden = state.screen !== 'challenge';
  clEl().hidden = state.screen !== 'classroom';
  atEl().hidden = state.screen !== 'atlas';
  if (state.screen === 'atlas') renderAtlas(atEl(), ctx());
  frEl().hidden = state.screen !== 'france';
  if (state.screen === 'france') renderFrance(frEl());
  if (state.screen === 'classroom') renderClassroom(clEl(), ctx());
  if (state.screen === 'challenge') renderChallenge(chEl(), ctx());
  if (state.screen === 'lab') renderLab(labEl());
  if (state.screen === 'calendar') renderCalendar(calEl(), ctx());
  refreshNav();
  // Always keep the hidden screen current too, so a language switch can never
  // leave a stale-language home behind a claim (and vice versa).
  renderHome(homeEl(), ctx());
  if (other) {
    homeEl().hidden = true; claimEl().hidden = true; claimEl().textContent = '';
  } else if (!claim) {
    homeEl().hidden = false;
    claimEl().hidden = true;
    claimEl().textContent = '';
  } else {
    homeEl().hidden = true;
    claimEl().hidden = false;
    renderClaim(claimEl(), ctx());
  }
  renderFooter();
  writeHash();
}

function ctx() {
  return {
    claims,
    verdicts,
    state,
    get claim() {
      return claims.find(c => c.id === state.claimId) ||
             (state.claimId ? null : claims[0]);
    },
    actions: {
      refreshCalendar() { rerender(); },
      refreshChallenge() { rerender(); },
      refreshClassroom() { rerender(); },
      openClaim(id) {
        state.screen = 'cases';
        state.claimId = id;
        const c = claims.find(x => x.id === id);
        const ci = c.interpretations || [];
        state.interp = ci[0] ? ci[0].id : null;
        rerender();
        window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
        requestAnimationFrame(() => window.scrollTo({ top: 0, left: 0, behavior: 'instant' }));
      },
      back() {
        state.claimId = null;
        rerender();
        window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
      },
      setPlace(pid) {
        state.place = pid;
        rerender();
      },
      setInterp(iid) {
        state.interp = iid;
        rerender();
      },
      placeBet(vkey, value) {
        sessionStorage.setItem('bet:' + vkey, value);
        rerender();
        const panel = claimEl().querySelector('.verdict-panel');
        if (panel) {
          panel.scrollIntoView({ block: 'start', behavior: 'smooth' });
          window.scrollBy(0, -24);
        }
      },
    },
  };
}

function renderFooter() {
  const f = document.getElementById('site-footer');
  f.textContent = '';
  // CC BY 4.0 attribution: link the data source and the license itself.
  const LINKS = {
    'Open-Meteo': 'https://open-meteo.com/en/docs/historical-weather-api',
    'ERA5': 'https://doi.org/10.24381/cds.adbb2d47',
    'Copernicus Climate Change Service': 'https://climate.copernicus.eu/',
    'CC BY 4.0': 'https://creativecommons.org/licenses/by/4.0/',
  };
  const parts = t('home.footer').split(/(Open-Meteo|ERA5|Copernicus Climate Change Service|CC BY 4\.0)/g);
  for (const part of parts) {
    if (LINKS[part]) {
      const a = document.createElement('a');
      a.href = LINKS[part];
      a.target = '_blank';
      a.rel = 'noopener';
      a.textContent = part;
      f.appendChild(a);
    } else if (part) {
      f.appendChild(document.createTextNode(part));
    }
  }
}

// ---------- navigation ----------

function refreshNav() {
  const cur = state.screen === 'lab' ? 'lab' : (state.screen === 'calendar' ? 'calendar' : (state.screen === 'challenge' ? 'challenge' : (state.screen === 'classroom' ? 'classroom' : (state.screen === 'france' ? 'france' : (state.screen === 'atlas' ? 'atlas' : 'home')))));
  document.getElementById('site-nav').setAttribute('aria-label', t('nav.label'));
  for (const b of document.querySelectorAll('.nav-link')) {
    const k = b.dataset.nav;
    b.textContent = k === 'lab' ? t('nav.lab') : (k === 'calendar' ? t('nav.calendar') : (k === 'challenge' ? t('nav.challenge') : (k === 'classroom' ? t('nav.classroom') : (k === 'france' ? t('nav.france') : (k === 'atlas' ? t('nav.atlas') : t('nav.cases'))))));
    if (k === cur) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
  }
  const curBtn = document.querySelector('.nav-link[aria-current="page"]');
  if (curBtn && curBtn.scrollIntoView) curBtn.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  window.dispatchEvent(new Event('app-rendered'));
}
// Scroll cue for the header nav strip (visible only when links are cut off).
function wireNavCue() {
  const nav = document.getElementById('site-nav');
  const bs = document.getElementById('nav-more-start');
  const be = document.getElementById('nav-more-end');
  const rtl = () => document.documentElement.dir === 'rtl';
  const update = () => {
    // scrollLeft is 0 at the inline-start edge in all modern browsers (negative in RTL); use magnitude.
    const max = nav.scrollWidth - nav.clientWidth;
    const pos = Math.abs(nav.scrollLeft);
    bs.hidden = !(max > 2 && pos > 2);
    be.hidden = !(max > 2 && pos < max - 2);
  };
  const step = (dir) => nav.scrollBy({ left: (rtl() ? -dir : dir) * nav.clientWidth * 0.6 });
  be.addEventListener('click', () => step(1));
  bs.addEventListener('click', () => step(-1));
  nav.addEventListener('scroll', update, { passive: true });
  window.addEventListener('resize', update);
  onLangChange(() => requestAnimationFrame(update));
  window.addEventListener('app-rendered', update);
  requestAnimationFrame(update);
  window.__navCueUpdate = update;
}
function wireNav() {
  wireNavCue();
  document.getElementById('nav-home').addEventListener('click', () => { state.screen = 'cases'; state.claimId = null; rerender(); window.scrollTo({ top: 0 }); });
  document.getElementById('nav-lab').addEventListener('click', () => { state.screen = 'lab'; rerender(); window.scrollTo({ top: 0 }); });
  document.getElementById('nav-calendar').addEventListener('click', () => { state.screen = 'calendar'; rerender(); window.scrollTo({ top: 0 }); });
  document.getElementById('nav-atlas').addEventListener('click', () => { state.screen = 'atlas'; rerender(); window.scrollTo({ top: 0 }); });
  document.getElementById('nav-france').addEventListener('click', () => { state.screen = 'france'; rerender(); window.scrollTo({ top: 0 }); });
  document.getElementById('nav-classroom').addEventListener('click', () => { state.screen = 'classroom'; rerender(); window.scrollTo({ top: 0 }); });
  document.getElementById('nav-challenge').addEventListener('click', () => { setChallengeCases(null); state.screen = 'challenge'; rerender(); window.scrollTo({ top: 0 }); });
  window.addEventListener('lab-changed', writeHash);
  window.addEventListener('atlas-changed', writeHash);
  window.addEventListener('hashchange', () => { readHash(); rerender(); window.scrollTo({ top: 0 }); });
}

// ---------- language toggle ----------

function wireLangToggle() {
  const btn = document.getElementById('lang-toggle');
  const refresh = () => { btn.textContent = t('nav.lang'); btn.removeAttribute('aria-label'); };
  btn.addEventListener('click', () => setLang(getLang() === 'ar' ? 'en' : 'ar'));
  onLangChange(rerender);
  onLangChange(refresh);
  refresh();
}

function wireBrandHome() {
  const brand = document.getElementById('brand-home');
  const go = () => { state.screen = 'cases'; state.claimId = null; rerender(); };
  brand.addEventListener('click', go);
  brand.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); }
  });
}

// ---------- boot ----------

async function boot() {
  applyDocumentLang();
  wireLangToggle();
  wireBrandHome();
  wireNav();
  try {
    await loadData();
    readHash();
  } catch (err) {
    homeEl().textContent =
      'Could not load data. Serve the app over HTTP, e.g. ' +
      '`npx http-server` from the repo root, then open /app/index.html. (' + err.message + ')';
    console.error(err);
    return;
  }
  rerender();
}

boot();
