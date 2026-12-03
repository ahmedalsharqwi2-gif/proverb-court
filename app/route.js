// Hash routing helper. No DOM access, so tests can import it in Node.
// The canonical scheme is #lang=en&screen=atlas (written by writeHash).
// A bare hash such as #atlas or #/france is also accepted and rewritten
// to the canonical form: #atlas -> screen=atlas, #C2 -> claim=C2.

export const BARE_SCREENS = ['lab', 'calendar', 'challenge', 'atlas', 'france', 'classroom'];
export const BARE_HOME = ['home', 'cases'];

// Returns the hash body (without '#') in canonical key=value form.
// `claimIds` is the list of valid claim ids (case-insensitive match).
export function normalizeHash(hash, claimIds = []) {
  const body = String(hash || '').replace(/^#/, '').replace(/^\/+/, '');
  if (!body) return '';
  const parts = body.split('&');
  const first = parts[0];
  if (first.includes('=')) return body; // canonical scheme, unchanged
  const word = decodeURIComponent(first.replace(/\+/g, ' ')).trim().toLowerCase().replace(/\/+$/, '');
  const rest = parts.slice(1).filter(Boolean);
  if (BARE_SCREENS.includes(word)) return ['screen=' + word, ...rest].join('&');
  if (BARE_HOME.includes(word)) return rest.join('&');
  const cid = claimIds.find((c) => c.toLowerCase() === word);
  if (cid) return ['claim=' + cid, ...rest].join('&');
  return body;
}
