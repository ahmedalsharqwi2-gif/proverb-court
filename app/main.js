// main.js — bootstrap: fetch claims + verdicts, own the app state, render via ui.js.

import { t, setLang, getLang, applyDocumentLang, onLangChange, placeIds } from './i18n.js';
import { renderHome, renderClaim } from './ui.js';

const CLAIM_IDS = ['C1', 'C2'];

const state = {
  lang: getLang(),
  place: 'cairo',        // default place
  claimId: null,         // null → home screen
  interp: null,          // interpretation id within current claim
};

let claims = [];         // parsed claims/*.json
let verdicts = {};       // parsed app/verdicts.json

// ---------- data loading (one-time, cached) ----------

async function fetchJSON(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`fetch ${url} → ${res.status}`);
  return res.json();
}

const CLAIM_IDS = ['C1', 'C2', 'C3', 'C6', 'G1', 'UK1', 'UK2'];

async function loadData() {
  const [loaded, v] = await Promise.all([
    Promise.all(CLAIM_IDS.map((id) => fetchJSON(`../claims/${id}.json`))),
    fetchJSON('verdicts.json'),
  ]);
  claims = loaded;
  verdicts = v;
}

// ---------- rendering ----------

function homeEl()   { return document.getElementById('screen-home'); }
function claimEl()  { return document.getElementById('screen-claim'); }

function rerender() {
  const claim = claims.find(c => c.id === state.claimId);
  if (!claim) {
    homeEl().hidden = false;
    claimEl().hidden = true;
    renderHome(homeEl(), ctx());
  } else {
    homeEl().hidden = true;
    claimEl().hidden = false;
    renderClaim(claimEl(), ctx());
  }
  renderFooter();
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
      openClaim(id) {
        state.claimId = id;
        const c = claims.find(x => x.id === id);
        state.interp = c.interpretations[0].id;
        rerender();
        window.scrollTo({ top: 0 });
      },
      back() {
        state.claimId = null;
        rerender();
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
      },
    },
  };
}

function renderFooter() {
  const f = document.getElementById('site-footer');
  f.textContent = t('home.footer');
}

// ---------- language toggle ----------

function wireLangToggle() {
  const btn = document.getElementById('lang-toggle');
  const refresh = () => { btn.textContent = t('nav.lang'); };
  btn.addEventListener('click', () => setLang(getLang() === 'ar' ? 'en' : 'ar'));
  onLangChange(rerender);
  onLangChange(refresh);
  refresh();
}

function wireBrandHome() {
  const brand = document.getElementById('brand-home');
  const go = () => { state.claimId = null; rerender(); };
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
  try {
    await loadData();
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
