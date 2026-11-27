/**
 * Hàm DOCSOTIEN cho Google Sheets – đọc số tiền thành chữ tiếng Việt.
 * Nguồn: https://docso.co/ham-excel/ (miễn phí, dùng tùy ý)
 *
 * Cách dùng:
 *   =DOCSOTIEN(A1)                 → Một triệu hai trăm nghìn đồng
 *   =DOCSOTIEN(A1; "")             → không kèm đơn vị
 *   =DOCSOTIEN(A1; "đồng"; TRUE)   → thêm "chẵn" ở cuối
 *   =DOCSOTIEN(A2:A100)            → đọc cả cột một lần
 *
 * Quy tắc chuẩn kế toán (linh, mười lăm, hai mươi tư, không trăm…),
 * số lẻ được làm tròn đến đồng.
 */

var DST_D = ['không', 'một', 'hai', 'ba', 'bốn', 'năm', 'sáu', 'bảy', 'tám', 'chín'];

function dstTriple_(n, inner) {
  var h = Math.floor(n / 100), t = Math.floor(n / 10) % 10, v = n % 10, w = [], said = false;
  if (h > 0 || inner) { w.push(DST_D[h], 'trăm'); said = true; }
  if (t === 0) {
    if (v > 0) { if (said || inner) w.push('linh'); w.push(DST_D[v]); }
  } else if (t === 1) {
    w.push('mười');
    if (v === 5) w.push('lăm'); else if (v > 0) w.push(DST_D[v]);
  } else {
    w.push(DST_D[t], 'mươi');
    if (v === 1) w.push('mốt');
    else if (v === 4) w.push('tư');
    else if (v === 5) w.push('lăm');
    else if (v > 0) w.push(DST_D[v]);
  }
  return w.join(' ');
}

function dstBelowBillion_(n, inner) {
  var g = [Math.floor(n / 1e6), Math.floor(n / 1e3) % 1000, n % 1000], sc = ['triệu', 'nghìn', ''], w = [], started = false;
  for (var i = 0; i < 3; i++) {
    if (g[i] === 0) continue;
    w.push(dstTriple_(g[i], started || inner));
    if (sc[i]) w.push(sc[i]);
    started = true;
  }
  return w.join(' ');
}

function dstDigits_(s, inner) {
  if (s.length > 9) {
    var lo = parseInt(s.slice(-9), 10);
    var r = dstDigits_(s.slice(0, s.length - 9), inner) + ' tỷ';
    if (lo > 0) r += ' ' + dstBelowBillion_(lo, true);
    return r;
  }
  return dstBelowBillion_(parseInt(s, 10), inner);
}

function dstClean_(s) {
  s = String(s).replace(/\s/g, '');
  var neg = false;
  if (s.charAt(0) === '-') { neg = true; s = s.slice(1); }
  var hasDot = s.indexOf('.') >= 0, hasComma = s.indexOf(',') >= 0;
  if (hasDot && hasComma) return null;
  if (hasDot || hasComma) {
    var p = s.split(hasDot ? '.' : ',');
    if (p[0].length < 1 || p[0].length > 3) return null;
    for (var i = 1; i < p.length; i++) if (p[i].length !== 3) return null;
    s = p.join('');
  }
  if (!/^\d+$/.test(s)) return null;
  return { s: s, neg: neg };
}

/**
 * Đọc số tiền thành chữ tiếng Việt.
 * @param {number} soTien Số tiền, ô hoặc vùng ô.
 * @param {string} donVi (Không bắt buộc) Đơn vị, mặc định "đồng"; để "" nếu không cần đơn vị.
 * @param {boolean} chan (Không bắt buộc) TRUE để thêm chữ "chẵn" ở cuối.
 * @return Số tiền bằng chữ.
 * @customfunction
 */
function DOCSOTIEN(soTien, donVi, chan) {
  if (Array.isArray(soTien)) return soTien.map(function (row) {
    return row.map(function (v) { return DOCSOTIEN(v, donVi, chan); });
  });
  if (soTien === '' || soTien === null || soTien === undefined) return '';
  var s, neg = false;
  if (typeof soTien === 'number') {
    if (!isFinite(soTien)) throw new Error('Số không hợp lệ');
    neg = soTien < 0;
    s = BigInt(Math.round(Math.abs(soTien))).toString();
  } else if (typeof soTien === 'string') {
    var c = dstClean_(soTien);
    if (!c) throw new Error('Không đọc được số: ' + soTien);
    s = c.s; neg = c.neg;
  } else {
    throw new Error('Số không hợp lệ');
  }
  s = s.replace(/^0+(?=\d)/, '');
  if (s.length > 27) throw new Error('Số quá lớn (tối đa 27 chữ số)');
  var r = s === '0' ? DST_D[0] : (neg ? 'âm ' : '') + dstDigits_(s, false);
  var dv = donVi === undefined || donVi === null ? 'đồng' : String(donVi).trim();
  if (dv) { r += ' ' + dv; if (chan === true) r += ' chẵn'; }
  return r.charAt(0).toUpperCase() + r.slice(1);
}
