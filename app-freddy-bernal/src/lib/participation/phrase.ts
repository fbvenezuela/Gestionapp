import { PHRASE_RULES, phraseWordCount } from './mailboxes';

// The frase clave as the person writes it (decision 4 of 03/12/2026): compared without capitals, accents, punctuation
// or extra spaces, so «Caballo  verde, luna río» and «caballo verde luna rio» are the same phrase. A phrase of the person
// needs PHRASE_RULES.ownMinWords words or more and must not be the code, a contact of the person or one word repeated.
// Pure: the browser says the same before sending; the server decides.

/** The canonical form a phrase is hashed in: small letters without accents (ñ → n), digits, one space between words. */
export function normalizePhrase(text: string | null | undefined): string {
  return String(text ?? '')
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

export const OWN_PHRASE_SHORT = `Escriba una frase de ${PHRASE_RULES.ownMinWords} palabras o más, o toque «Sugerir una frase».`;
export const OWN_PHRASE_WEAK = 'Esa frase es muy fácil de adivinar. Escriba otra o toque «Sugerir una frase».';

/** Why a phrase the person wrote cannot be used, or null. `avoid`: the code and the contact they gave, if any. */
export function ownPhraseProblem(text: string, avoid: readonly (string | null | undefined)[] = []): string | null {
  const norm = normalizePhrase(text);
  if (phraseWordCount(norm) < PHRASE_RULES.ownMinWords || norm.length > 200) return OWN_PHRASE_SHORT;
  const words = norm.split(' ');
  if (new Set(words).size < Math.ceil(words.length / 2)) return OWN_PHRASE_WEAK;
  const compact = norm.replace(/ /g, '');
  for (const a of avoid) {
    const x = normalizePhrase(a).replace(/ /g, '');
    if (x.length >= 4 && (compact.includes(x) || x.includes(compact))) return OWN_PHRASE_WEAK;
  }
  if (/^(uno dos tres cuatro|a b c d|hola hola)/.test(norm) || /(.)\1{5,}/.test(compact)) return OWN_PHRASE_WEAK;
  return null;
}
