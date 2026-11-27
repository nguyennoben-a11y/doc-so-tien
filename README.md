# doc-so-tien — Vietnamese amount in words (đọc số tiền thành chữ)

Convert numbers to Vietnamese words the way invoices, contracts and payment orders require — plus English "amount in words" for VND, USD and EUR. Zero dependencies, BigInt-based, runs in the browser and Node.js. Also ships an **Excel VBA function `=DocSoTien(A1)`** and a **Google Sheets function `=DOCSOTIEN(A1)`**.

This is the engine behind **[docso.co](https://docso.co)** — a free online tool to write Vietnamese amounts in words.

```
1250000   → Một triệu hai trăm năm mươi nghìn đồng
1005000   → Một triệu không trăm linh năm nghìn đồng
104       → Một trăm linh bốn đồng
1tr250    → Một triệu hai trăm năm mươi nghìn đồng
2,5 tỷ    → Hai tỷ năm trăm triệu đồng

1250000   → One million two hundred and fifty thousand dong   (docso-en.js)
1250,75 USD → One thousand two hundred and fifty dollars and seventy-five cents
```

## Why another number-to-words library?

Vietnamese has rules that generic converters get wrong:

- **linh / lẻ** for a zero tens digit: 104 = *một trăm linh bốn*
- **mươi / mười**, **mốt** (21 = *hai mươi mốt*), **lăm / nhăm** (25 = *hai mươi lăm*, but 15 is always *mười lăm*), **tư / bốn** (24 = *hai mươi tư*, but 4 and 14 use *bốn*)
- **không trăm** inside a number: 1.005.000 = *một triệu không trăm linh năm nghìn* (accounting standard; optional short form)
- nested **tỷ** above a billion: 1.500 tỷ = *một nghìn năm trăm tỷ*
- flexible input people actually type: `1.250.000`, `1,250,000`, `1,25 triệu`, `1tr250`, `500k`, `1 tỷ 250 triệu`
- up to 33 integer digits, exact (BigInt, no floating-point errors)

## Usage (browser or Node, ES module)

```js
import { docSoTien } from './docso.js';
import { docSoTienEn } from './docso-en.js';

docSoTien('1250000').text;                       // "Một triệu hai trăm năm mươi nghìn đồng"
docSoTien('1005000', { zeroHundreds: false }).text; // "Một triệu linh năm nghìn đồng"
docSoTien('105', { linh: 'lẻ' }).text;           // "Một trăm lẻ năm đồng"
docSoTien('500000', { chan: true }).text;        // "Năm trăm nghìn đồng chẵn"
docSoTien('12,5', { currency: 'USD' }).text;     // "Mười hai đô la Mỹ và năm mươi xu"

docSoTienEn('1005000').text;                     // "One million five thousand dong"
docSoTienEn('105', { and: false }).text;         // "One hundred five dong" (US style)
docSoTienEn('99,5', { currency: 'EUR', only: true }).text; // "Ninety-nine euros and fifty cents only"
```

Every call returns `{ ok, text, formatted, value }` or `{ ok: false, error }` for invalid input.

### Vietnamese options (`docSoTien`)

| Option | Values | Default |
|---|---|---|
| `linh` | `'linh'` \| `'lẻ'` | `'linh'` |
| `lam` | `'lăm'` \| `'nhăm'` | `'lăm'` |
| `tu` | `'tư'` \| `'bốn'` | `'tư'` |
| `nghin` | `'nghìn'` \| `'ngàn'` | `'nghìn'` |
| `ty` | `'tỷ'` \| `'tỉ'` | `'tỷ'` |
| `zeroHundreds` | read "không trăm" inside numbers | `true` |
| `currency` | `'VND'` \| `'USD'` \| `'EUR'` \| `'NONE'` | `'VND'` |
| `decimal` | `'unit'` (xu/cent) \| `'phay'` | `'unit'` |
| `subunit` | `'xu'` \| `'cent'` | `'xu'` |
| `chan` | append "chẵn" | `false` |
| `capitalize` | capitalize first letter | `true` |

### English options (`docSoTienEn`)

| Option | Values | Default |
|---|---|---|
| `currency` | `'VND'` \| `'USD'` \| `'EUR'` \| `'NONE'` | `'VND'` |
| `and` | British "one hundred and five" (`true`) or US "one hundred five" (`false`) | `true` |
| `vnd` | `'dong'` \| `'Vietnamese dong'` \| `'VND'` | `'dong'` |
| `only` | append "only" (cheques, invoices) | `false` |
| `letterCase` | `'sentence'` \| `'title'` \| `'upper'` \| `'lower'` | `'sentence'` |

## Excel: `=DocSoTien(A1)`

1. Open your workbook, press **Alt+F11** → *Insert* → *Module*.
2. Paste the contents of [`DocSoTien.bas`](DocSoTien.bas) (or *File → Import File…* the .bas).
3. Save as **.xlsm**. Use it like any function:

```
=DocSoTien(A2)                 → Một triệu hai trăm năm mươi nghìn đồng
=DocSoTien(A2; "USD")          → ... đô la Mỹ
=DocSoTien(A2; ; TRUE)         → ... đồng chẵn
```

The .bas file is pure ASCII (Vietnamese letters are decoded at runtime), so it never breaks because of VBA editor code pages.

## Google Sheets: `=DOCSOTIEN(A1)`

*Extensions → Apps Script*, paste [`DocSoTien.gs`](DocSoTien.gs), save. Works on ranges too: `=DOCSOTIEN(A2:A100)`.

## Tests

```
node --test
```

The JavaScript, VBA and Apps Script versions are cross-checked against each other on 40,000+ numbers in the docso.co test suite.

## Tiếng Việt

Thư viện đọc số tiền thành chữ tiếng Việt, đúng quy tắc ghi hóa đơn, ủy nhiệm chi, hợp đồng (linh/lẻ, mươi/mười, mốt, lăm/nhăm, tư/bốn, "không trăm"). Có kèm hàm Excel `=DocSoTien()` (VBA) và Google Sheets `=DOCSOTIEN()`, cùng bản đọc tiếng Anh. Dùng trực tuyến miễn phí tại **[docso.co](https://docso.co)** — có chế độ [đổi hàng loạt](https://docso.co/hang-loat/), [hướng dẫn cài hàm Excel](https://docso.co/ham-excel/) và [đọc số tiền bằng tiếng Anh](https://docso.co/tieng-anh/).

## License

MIT
