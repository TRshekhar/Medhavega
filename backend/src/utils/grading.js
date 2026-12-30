'use strict';

/**
 * Written-answer grading.  gradeAnswer(given, expected, { numericTolerance, fuzzy }) -> { accepted, reason }
 *
 *  - `expected` may list alternatives separated by " | ", " ; " or " / " (with spaces around them).
 *  - Case, accents, punctuation and extra spaces are ignored.
 *  - Numbers match numerically within `numericTolerance`; number words count ("seven" = 7, "twenty one" = 21).
 *  - Word order is ignored ("Gandhi Mahatma" = "Mahatma Gandhi").
 *  - fuzzy: small spelling mistakes are accepted (1 typo from 5 letters, 2 typos from 9 letters).
 *    Never for answers that contain digits, so "Apollo 11" is not accepted for "Apollo 12".
 *
 * NOTE: stand-in written for the server; replace this file with the one from backend-grading.zip if you want
 * the exact same rules as the History "Written answers" review page. The call signature is the same.
 */

const ONES = {
  zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
  eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17,
  eighteen: 18, nineteen: 19,
};
const TENS = { twenty: 20, thirty: 30, forty: 40, fourty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90 };

const ALT_SPLIT = /\s+[|;/]\s+|\s*\|\s*/;

function clean(text) {
  return String(text ?? '')
    .normalize('NFD').replace(/[̀-ͯ]/g, '')   // accents
    .toLowerCase()
    .replace(/(\d),(?=\d{3}\b)/g, '$1')                    // 1,000 -> 1000
    .replace(/[^\p{L}\p{N}.\s-]/gu, ' ')                  // punctuation (keeps . and - for numbers)
    .replace(/(?<!\d)\.|\.(?!\d)/g, ' ')                  // a dot that is not a decimal point
    .replace(/(?<!^|\s)-|-(?!\d)/g, ' ')                 // a hyphen that is not a minus sign
    .replace(/\s+/g, ' ')
    .trim();
}

/** "twenty one" -> 21, "one hundred five" -> 105, anything else -> null. */
function wordsToNumber(tokens) {
  if (!tokens.length) return null;
  let total = 0;
  let current = 0;
  for (const t of tokens) {
    if (t in ONES) current += ONES[t];
    else if (t in TENS) current += TENS[t];
    else if (t === 'hundred') current = (current || 1) * 100;
    else if (t === 'thousand') { total += (current || 1) * 1000; current = 0; }
    else if (t !== 'and') return null;
  }
  return total + current;
}

function toNumber(text) {
  const t = clean(text);
  if (t === '') return null;
  if (/^-?\d+(\.\d+)?$/.test(t)) return Number(t);
  return wordsToNumber(t.replace(/-/g, ' ').split(' '));
}

function levenshtein(a, b, max) {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i += 1) {
    const cur = [i];
    let best = i;
    for (let j = 1; j <= b.length; j += 1) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      best = Math.min(best, cur[j]);
    }
    if (best > max) return max + 1;
    prev = cur;
  }
  return prev[b.length];
}

const sortedWords = (s) => s.split(' ').sort().join(' ');

function matchesOne(given, expected, { numericTolerance, fuzzy }) {
  const a = clean(given);
  const b = clean(expected);
  if (!a || !b) return false;

  const na = toNumber(given);
  const nb = toNumber(expected);
  if (na !== null && nb !== null) return Math.abs(na - nb) <= numericTolerance;

  if (a === b || sortedWords(a) === sortedWords(b)) return true;

  if (!fuzzy || /\d/.test(b) || /\d/.test(a)) return false;
  const x = sortedWords(a);
  const y = sortedWords(b);
  const allowed = y.length >= 9 ? 2 : y.length >= 5 ? 1 : 0;
  return allowed > 0 && levenshtein(x, y, allowed) <= allowed;
}

function gradeAnswer(given, expected, { numericTolerance = 0, fuzzy = true } = {}) {
  const options = { numericTolerance, fuzzy };
  const alternatives = String(expected ?? '').split(ALT_SPLIT).filter((s) => s.trim() !== '');
  for (const alt of alternatives.length ? alternatives : [String(expected ?? '')]) {
    if (matchesOne(given, alt, options)) return { accepted: true, reason: 'match' };
  }
  return { accepted: false, reason: 'no_match' };
}

module.exports = { gradeAnswer };
