/*!
 * docso-en.js — Đọc số tiền thành chữ tiếng Anh (VND, USD, EUR).
 * Dùng chung bộ phân tích chuỗi nhập của docso.js (hiểu 1.250.000, 1tr250, 500k, 1,5 tỷ…).
 *
 *   import { docSoTienEn } from './docso-en.js';
 *   docSoTienEn('1tr250').text  // "One million two hundred and fifty thousand dong"
 */
import { parseAmount, formatAmount } from './docso.js';

const ONES = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten',
  'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
// Hệ đếm ngắn (short scale) dùng trong tiếng Anh hiện đại: billion = 10^9, trillion = 10^12
const SCALES = ['', 'thousand', 'million', 'billion', 'trillion', 'quadrillion', 'quintillion',
  'sextillion', 'septillion', 'octillion', 'nonillion'];

export const EN_DEFAULTS = Object.freeze({
  currency: 'VND',     // 'VND' | 'USD' | 'EUR' | 'NONE'
  and: true,           // true: kiểu Anh "one hundred and five" · false: kiểu Mỹ "one hundred five"
  vnd: 'dong',         // 'dong' | 'Vietnamese dong' | 'VND'
  only: false,         // thêm "only" ở cuối (hay dùng trên hóa đơn, séc)
  letterCase: 'sentence', // 'sentence' | 'title' | 'upper' | 'lower'
});

export const EN_CURRENCIES = Object.freeze({
  VND: { one: 'dong', many: 'dong' },
  USD: { one: 'dollar', many: 'dollars', subOne: 'cent', subMany: 'cents' },
  EUR: { one: 'euro', many: 'euros', subOne: 'cent', subMany: 'cents' },
  NONE: {},
});

function below100(n) {
  if (n < 20) return ONES[n];
  const t = TENS[Math.floor(n / 10)], u = n % 10;
  return u ? t + '-' + ONES[u] : t;
}

function triple(n, useAnd) {
  const h = Math.floor(n / 100), r = n % 100, w = [];
  if (h) w.push(ONES[h], 'hundred');
  if (r) { if (h && useAnd) w.push('and'); w.push(below100(r)); }
  return w;
}

/** Đọc chuỗi chữ số nguyên → tiếng Anh thường, không đơn vị. */
export function intToWords(digits, opts = {}) {
  const o = { ...EN_DEFAULTS, ...opts };
  const s = String(digits).replace(/^0+/, '');
  if (!/^\d*$/.test(s)) throw new Error('intToWords chỉ nhận chuỗi chữ số');
  if (s === '') return ONES[0];
  const groups = [];
  for (let i = s.length; i > 0; i -= 3) groups.unshift(parseInt(s.slice(Math.max(0, i - 3), i), 10));
  if (groups.length > SCALES.length) throw new Error('Số quá lớn');
  const w = [];
  groups.forEach((g, i) => {
    if (!g) return;
    const last = i === groups.length - 1;
    // Kiểu Anh: "one thousand and five", "two million and fifty"
    if (o.and && last && g < 100 && w.length) w.push('and');
    w.push(...triple(g, o.and));
    const sc = SCALES[groups.length - 1 - i];
    if (sc) w.push(sc);
  });
  return w.join(' ');
}

function applyCase(text, mode) {
  if (mode === 'upper') return text.toUpperCase();
  if (mode === 'lower') return text;
  if (mode === 'title') return text.replace(/[a-z]+/g, (w) => (w === 'and' ? w : w[0].toUpperCase() + w.slice(1)));
  return text ? text[0].toUpperCase() + text.slice(1) : text;
}

/** Đọc giá trị đã phân tích ({negative, int, frac}) → tiếng Anh. */
export function readAmountEn(v, opts = {}) {
  const o = { ...EN_DEFAULTS, ...opts };
  const cur = EN_CURRENCIES[o.currency] || EN_CURRENCIES.VND;
  let { int, frac } = v;
  frac = frac || '';
  const w = [];
  if (cur.subOne) {
    // USD/EUR: làm tròn tới cent (nửa lên)
    let cents = BigInt(int) * 100n + BigInt((frac + '00').slice(0, 2));
    if (+(frac[2] || 0) >= 5) cents += 1n;
    int = (cents / 100n).toString();
    const c = Number(cents % 100n);
    if (int !== '0' || c === 0) w.push(intToWords(int, o), int === '1' ? cur.one : cur.many);
    if (c > 0) {
      if (int !== '0') w.push('and');
      w.push(below100(c), c === 1 ? cur.subOne : cur.subMany);
    }
  } else {
    w.push(intToWords(int, o));
    const f = frac.replace(/0+$/, '');
    if (f) w.push('point', ...[...f].map((d) => ONES[+d]));
    if (o.currency === 'VND') w.push(o.vnd || 'dong');
  }
  if (o.only && o.currency !== 'NONE') w.push('only');
  if (v.negative) w.unshift('minus');
  return applyCase(w.join(' '), o.letterCase);
}

/** Nhập chuỗi bất kỳ → { ok, text, formatted, value } hoặc { ok:false, error }. */
export function docSoTienEn(input, opts = {}) {
  let value;
  try { value = parseAmount(input); } catch (e) { return { ok: false, error: e.message }; }
  return { ok: true, text: readAmountEn(value, opts), formatted: formatAmount(value), value, ambiguous: value.ambiguous };
}

export default docSoTienEn;
