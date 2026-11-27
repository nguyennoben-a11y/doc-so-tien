/*!
 * docso.js — Đọc số tiền thành chữ tiếng Việt.
 * Chạy hoàn toàn trên trình duyệt / Node (ES module), không phụ thuộc thư viện ngoài.
 *
 *   import { docSoTien } from './docso.js';
 *   docSoTien('1tr250').text  // "Một triệu hai trăm năm mươi nghìn đồng"
 */

const DIGITS = ['không', 'một', 'hai', 'ba', 'bốn', 'năm', 'sáu', 'bảy', 'tám', 'chín'];
const MAX_INT_DIGITS = 33; // tới hàng "nghìn tỷ tỷ tỷ"

export const DEFAULTS = Object.freeze({
  linh: 'linh',        // 'linh' | 'lẻ'      : 105 → một trăm linh năm / lẻ năm
  lam: 'lăm',          // 'lăm'  | 'nhăm'    : 25  → hai mươi lăm / nhăm (15 luôn "mười lăm")
  tu: 'tư',            // 'tư'   | 'bốn'     : 24  → hai mươi tư / bốn
  nghin: 'nghìn',      // 'nghìn'| 'ngàn'
  ty: 'tỷ',            // 'tỷ'   | 'tỉ'
  zeroHundreds: true,  // true: 1.005.000 → một triệu không trăm linh năm nghìn (chuẩn kế toán)
  currency: 'VND',     // 'VND' | 'USD' | 'EUR' | 'NONE'
  decimal: 'unit',     // 'unit': 12,50 USD → ... và năm mươi xu | 'phay': ... phẩy năm ...
  subunit: 'xu',       // 'xu' | 'cent'
  chan: false,         // thêm "chẵn" khi không có phần lẻ
  capitalize: true,    // viết hoa chữ đầu
});

export const CURRENCIES = Object.freeze({
  VND: { name: 'đồng', symbol: '₫' },
  USD: { name: 'đô la Mỹ', symbol: 'USD' },
  EUR: { name: 'euro', symbol: 'EUR' },
  NONE: { name: '', symbol: '' },
});

/* ------------------------------------------------------------------ */
/* Đọc phần nguyên                                                     */
/* ------------------------------------------------------------------ */

// Đọc 1 nhóm 3 chữ số (1..999). `inner` = nhóm không đứng đầu (có nhóm lớn hơn phía trước).
function readTriple(n, inner, o) {
  const h = Math.floor(n / 100), t = Math.floor(n / 10) % 10, u = n % 10;
  const w = [];
  let saidHundred = false;
  if (h > 0 || (inner && o.zeroHundreds)) {
    w.push(DIGITS[h], 'trăm');
    saidHundred = true;
  }
  if (t === 0) {
    if (u > 0) {
      if (saidHundred || inner) w.push(o.linh);
      w.push(DIGITS[u]);
    }
  } else if (t === 1) {
    w.push('mười');
    if (u === 5) w.push('lăm');
    else if (u > 0) w.push(DIGITS[u]);
  } else {
    w.push(DIGITS[t], 'mươi');
    if (u === 1) w.push('mốt');
    else if (u === 4) w.push(o.tu);
    else if (u === 5) w.push(o.lam);
    else if (u > 0) w.push(DIGITS[u]);
  }
  return w;
}

// n < 1.000.000.000
function readBelowBillion(n, inner, o) {
  const groups = [Math.floor(n / 1e6), Math.floor(n / 1e3) % 1000, n % 1000];
  const scales = ['triệu', o.nghin, ''];
  const w = [];
  let started = false;
  for (let i = 0; i < 3; i++) {
    if (groups[i] === 0) continue;
    w.push(...readTriple(groups[i], started || inner, o));
    if (scales[i]) w.push(scales[i]);
    started = true;
  }
  return w;
}

// s: chuỗi chữ số không có số 0 ở đầu, khác "0"
function readIntDigits(s, o, inner = false) {
  if (s.length > 9) {
    const hi = s.slice(0, s.length - 9).replace(/^0+/, '');
    const lo = parseInt(s.slice(-9), 10);
    const w = readIntDigits(hi, o, inner);
    w.push(o.ty);
    if (lo > 0) w.push(...readBelowBillion(lo, true, o));
    return w;
  }
  return readBelowBillion(parseInt(s, 10), inner, o);
}

/** Đọc một số nguyên (chuỗi chữ số) → chữ thường, không đơn vị. */
export function docSo(digits, opts = {}) {
  const o = { ...DEFAULTS, ...opts };
  const s = String(digits).replace(/^0+/, '');
  if (!/^\d*$/.test(s)) throw new Error('docSo chỉ nhận chuỗi chữ số');
  if (s === '') return DIGITS[0];
  return readIntDigits(s, o).join(' ');
}

// Phần thập phân khi đọc "phẩy": số 0 đầu đọc "không", phần còn lại ≤3 chữ số đọc như số, dài hơn đọc từng chữ số.
function readFraction(frac, o) {
  const f = frac.replace(/0+$/, '');
  if (!f) return [];
  const lead = f.match(/^0*/)[0].length;
  const w = Array(lead).fill(DIGITS[0]);
  const rest = f.slice(lead);
  if (rest.length <= 3) w.push(...readTriple(parseInt(rest, 10), false, o));
  else for (const ch of rest) w.push(DIGITS[+ch]);
  return w;
}

/* ------------------------------------------------------------------ */
/* Số thập phân chính xác bằng BigInt: value = m / 10^s                */
/* ------------------------------------------------------------------ */

const P10 = (e) => 10n ** BigInt(e);
const dec = (intStr, fracStr = '') => ({ m: BigInt((intStr || '0') + fracStr), s: fracStr.length });
const decShift = (d, e) => (d.s >= e ? { m: d.m, s: d.s - e } : { m: d.m * P10(e - d.s), s: 0 });
function decAdd(a, b) {
  const s = Math.max(a.s, b.s);
  return { m: a.m * P10(s - a.s) + b.m * P10(s - b.s), s };
}
function decParts(d) {
  const str = d.m.toString().padStart(d.s + 1, '0');
  const int = str.slice(0, str.length - d.s).replace(/^0+(?=\d)/, '');
  const frac = str.slice(str.length - d.s).replace(/0+$/, '');
  return { int, frac };
}

/* ------------------------------------------------------------------ */
/* Phân tích chuỗi nhập                                                */
/* ------------------------------------------------------------------ */

class ParseError extends Error {}

function validGroups(s, sep) {
  const p = s.split(sep);
  return /^\d{1,3}$/.test(p[0]) && p.slice(1).every((x) => /^\d{3}$/.test(x));
}

// Một cụm số thuần: 1250000 · 1.250.000 · 1,250,000 · 1.250.000,5 · 1,250,000.5 · 1,5 · 12.50
function parsePlain(tok) {
  const t = tok.replace(/['’_]/g, '');
  if (!/^[\d.,]+$/.test(t) || !/\d/.test(t)) throw new ParseError('Không đọc được số');
  const dots = (t.match(/\./g) || []).length;
  const commas = (t.match(/,/g) || []).length;
  let int = t, frac = '', ambiguous = false;
  if (dots && commas) {
    const decSep = t.lastIndexOf('.') > t.lastIndexOf(',') ? '.' : ',';
    const thSep = decSep === '.' ? ',' : '.';
    const parts = t.split(decSep);
    if (parts.length !== 2 || !validGroups(parts[0], thSep)) throw new ParseError('Dấu phân cách không hợp lệ');
    int = parts[0].split(thSep).join('');
    frac = parts[1];
  } else if (dots || commas) {
    const sep = dots ? '.' : ',';
    const parts = t.split(sep);
    if (parts.length > 2) {
      if (!validGroups(t, sep)) throw new ParseError('Dấu phân cách hàng nghìn không đúng');
      int = parts.join('');
    } else {
      const [a, b] = parts;
      if (b.length === 3 && /^\d{1,3}$/.test(a) && !/^0+$/.test(a)) {
        int = a + b; // 1.250 hoặc 1,250 → một nghìn hai trăm năm mươi
        ambiguous = true;
      } else {
        int = a || '0';
        frac = b;
      }
    }
  }
  if (!/^\d+$/.test(int) || !/^\d*$/.test(frac)) throw new ParseError('Không đọc được số');
  return { d: dec(int, frac), ambiguous };
}

const UNIT_RE = [
  [/^(triệu|trieu|tr|m)/, 6],
  [/^(tỷ|tỉ|ty|ti|b)/, 9],
  [/^(nghìn|nghin|ngàn|ngan|ng|k)/, 3],
];
const JUNK_RE = /(vnđ|vnd|đồng|dong|đô\s*la(\s*mỹ)?|đô|dollars?|usd|us\$|euros?|eur|chẵn|chan|[₫$€đ])/g;

/**
 * Phân tích chuỗi nhập → { negative, int, frac, ambiguous }.
 * Hỗ trợ: 1250000 · 1.250.000 · 1,250,000 · "1,25 triệu" · "1tr250" · "500k" · "1 tỷ 250 triệu" · (500.000) · -1.000
 */
export function parseAmount(input) {
  let s = String(input ?? '').normalize('NFC').toLowerCase().replace(/[−–—]/g, '-').replace(JUNK_RE, ' ').trim();
  let negative = false;
  if (/^\(.*\)$/.test(s)) { negative = true; s = s.slice(1, -1).trim(); }
  if (s.startsWith('-')) { negative = !negative; s = s.slice(1); }
  else if (s.startsWith('+')) s = s.slice(1);
  s = s.replace(/\s+/g, '');
  if (!s) throw new ParseError('Chưa nhập số');

  const parts = [];
  while (s) {
    const m = s.match(/^\d[\d.,'’_]*/) || (s[0] === '.' || s[0] === ',' ? s.match(/^[.,]\d+/) : null);
    if (!m) throw new ParseError(`Không hiểu "${s}"`);
    s = s.slice(m[0].length);
    let unit = 0;
    for (const [re, e] of UNIT_RE) {
      const u = s.match(re);
      if (u) { unit = e; s = s.slice(u[0].length); break; }
    }
    parts.push({ num: m[0], unit });
  }

  let total, ambiguous = false;
  if (parts.length === 1 && parts[0].unit === 0) {
    const p = parsePlain(parts[0].num.startsWith('.') || parts[0].num.startsWith(',') ? '0' + parts[0].num : parts[0].num);
    total = p.d; ambiguous = p.ambiguous;
  } else {
    total = { m: 0n, s: 0 };
    let prevUnit = Infinity;
    parts.forEach((p, i) => {
      if (p.unit === 0) {
        // "1tr250", "1 tỷ 2": số trần sau đơn vị = phần lẻ của đơn vị đó
        if (i !== parts.length - 1 || i === 0) throw new ParseError('Thiếu đơn vị sau số');
        const digits = p.num.replace(/\D/g, '');
        total = decAdd(total, decShift(dec('0', digits), prevUnit));
        return;
      }
      if (p.unit >= prevUnit) throw new ParseError('Đơn vị phải giảm dần (VD: 1 tỷ 250 triệu)');
      total = decAdd(total, decShift(parsePlain(p.num).d, p.unit));
      prevUnit = p.unit;
    });
  }
  const { int, frac } = decParts(total);
  if (int.length > MAX_INT_DIGITS) throw new ParseError('Số quá lớn');
  return { negative: negative && (int !== '0' || frac !== ''), int, frac, ambiguous };
}

/** Định dạng kiểu Việt Nam: 1.234.567,89 */
export function formatAmount({ negative, int, frac }) {
  const g = int.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return (negative ? '-' : '') + g + (frac ? ',' + frac : '');
}

/* ------------------------------------------------------------------ */
/* Hàm chính                                                           */
/* ------------------------------------------------------------------ */

function cap(str) { return str ? str[0].toLocaleUpperCase('vi') + str.slice(1) : str; }

/** Đọc một giá trị đã phân tích → chữ. */
export function readAmount(v, opts = {}) {
  const o = { ...DEFAULTS, ...opts };
  const cur = CURRENCIES[o.currency] || CURRENCIES.VND;
  let { int, frac } = v;
  const w = [];
  let hasFraction = false;

  const foreign = o.currency === 'USD' || o.currency === 'EUR';
  if (foreign && o.decimal === 'unit') {
    // Làm tròn tới 2 chữ số (xu/cent), nửa lên
    let cents = BigInt(int) * 100n + BigInt((frac + '00').slice(0, 2));
    if (+(frac[2] || 0) >= 5) cents += 1n;
    int = (cents / 100n).toString();
    const c = Number(cents % 100n);
    if (int !== '0' || c === 0) w.push(docSo(int, o), cur.name);
    if (c > 0) {
      if (int !== '0') w.push('và');
      w.push(readTriple(c, false, o).join(' '), o.subunit);
      hasFraction = true;
    }
  } else {
    w.push(docSo(int, o));
    const fw = readFraction(frac, o);
    if (fw.length) { w.push('phẩy', ...fw); hasFraction = true; }
    if (cur.name) w.push(cur.name);
  }
  if (o.chan && !hasFraction && cur.name) w.push('chẵn');
  if (v.negative) w.unshift('âm');
  const text = w.join(' ');
  return o.capitalize ? cap(text) : text;
}

/**
 * Nhập chuỗi bất kỳ → { ok, text, formatted, value, ambiguous } hoặc { ok:false, error }.
 */
export function docSoTien(input, opts = {}) {
  try {
    const value = parseAmount(input);
    return { ok: true, text: readAmount(value, opts), formatted: formatAmount(value), value, ambiguous: value.ambiguous };
  } catch (e) {
    if (e instanceof ParseError) return { ok: false, error: e.message };
    throw e;
  }
}

export default docSoTien;
