import test from 'node:test';
import assert from 'node:assert/strict';
import { docSoTien } from './docso.js';
import { docSoTienEn } from './docso-en.js';

const vi = (s, o) => docSoTien(s, o).text;
const en = (s, o) => docSoTienEn(s, o).text;

test('Vietnamese reading rules', () => {
  assert.equal(vi('0'), 'Không đồng');
  assert.equal(vi('104'), 'Một trăm linh bốn đồng');
  assert.equal(vi('105', { linh: 'lẻ' }), 'Một trăm lẻ năm đồng');
  assert.equal(vi('15'), 'Mười lăm đồng');
  assert.equal(vi('21'), 'Hai mươi mốt đồng');
  assert.equal(vi('24'), 'Hai mươi tư đồng');
  assert.equal(vi('25'), 'Hai mươi lăm đồng');
  assert.equal(vi('1250000'), 'Một triệu hai trăm năm mươi nghìn đồng');
  assert.equal(vi('1005000'), 'Một triệu không trăm linh năm nghìn đồng');
  assert.equal(vi('1005000', { zeroHundreds: false }), 'Một triệu linh năm nghìn đồng');
  assert.equal(vi('1500000000000'), 'Một nghìn năm trăm tỷ đồng');
  assert.equal(vi('500000', { chan: true }), 'Năm trăm nghìn đồng chẵn');
  assert.equal(vi('12,5', { currency: 'USD' }), 'Mười hai đô la Mỹ và năm mươi xu');
});

test('Flexible input', () => {
  for (const s of ['1250000', '1.250.000', '1,250,000', '1tr250', '1,25 triệu']) {
    assert.equal(vi(s), 'Một triệu hai trăm năm mươi nghìn đồng', s);
  }
  assert.equal(vi('500k'), 'Năm trăm nghìn đồng');
  assert.equal(vi('2,5 tỷ'), 'Hai tỷ năm trăm triệu đồng');
  assert.equal(docSoTien('abc').ok, false);
});

test('English amount in words', () => {
  assert.equal(en('1250000'), 'One million two hundred and fifty thousand dong');
  assert.equal(en('1005000'), 'One million five thousand dong');
  assert.equal(en('105', { and: false }), 'One hundred five dong');
  assert.equal(en('1250,75', { currency: 'USD' }), 'One thousand two hundred and fifty dollars and seventy-five cents');
  assert.equal(en('99,5', { currency: 'EUR', only: true }), 'Ninety-nine euros and fifty cents only');
  assert.equal(en('1000000000', { vnd: 'Vietnamese dong' }), 'One billion Vietnamese dong');
});
