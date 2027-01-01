/* 부품 그림과 값 계산. index.html과 cheatsheet.html이 같이 쓴다. */
const COLORS = [
  { n: '검정', c: '#17181a', d: 0, m: 0 },
  { n: '갈색', c: '#7a4320', d: 1, m: 1, t: 1 },
  { n: '빨강', c: '#d02a22', d: 2, m: 2, t: 2 },
  { n: '주황', c: '#f0801c', d: 3, m: 3 },
  { n: '노랑', c: '#f5d21f', d: 4, m: 4 },
  { n: '초록', c: '#22904a', d: 5, m: 5, t: 0.5 },
  { n: '파랑', c: '#2158c4', d: 6, m: 6, t: 0.25 },
  { n: '보라', c: '#7d3fb0', d: 7, m: 7, t: 0.1 },
  { n: '회색', c: '#8b9094', d: 8, m: 8 },
  { n: '흰색', c: '#ffffff', d: 9, m: 9 },
  { n: '금색', c: '#c9a13a', m: -1, t: 5 },
  { n: '은색', c: '#c3c8cc', m: -2, t: 10 },
];
const E24 = [10, 11, 12, 13, 15, 16, 18, 20, 22, 24, 27, 30, 33, 36, 39, 43, 47, 51, 56, 62, 68, 75, 82, 91];
const E96 = Array.from({ length: 96 }, (_, i) => Math.round(100 * 10 ** (i / 96)));
const E96M = { Z: 0.001, Y: 0.01, X: 0.1, A: 1, B: 10, H: 10, C: 100, D: 1e3, E: 1e4, F: 1e5 };
/* inch: 인치 코드, mm: 밀리 코드, l·w: 실제 길이·폭(mm), p: 칩저항 일반 정격(W) */
const SIZES = [
  { inch: '0201', mm: '0603', l: 0.6, w: 0.3, p: 0.05, pt: '1/20W' },
  { inch: '0402', mm: '1005', l: 1.0, w: 0.5, p: 0.0625, pt: '1/16W' },
  { inch: '0603', mm: '1608', l: 1.6, w: 0.8, p: 0.1, pt: '1/10W' },
  { inch: '0805', mm: '2012', l: 2.0, w: 1.25, p: 0.125, pt: '1/8W' },
  { inch: '1206', mm: '3216', l: 3.2, w: 1.6, p: 0.25, pt: '1/4W' },
  { inch: '1210', mm: '3225', l: 3.2, w: 2.5, p: 0.5, pt: '1/2W' },
  { inch: '2010', mm: '5025', l: 5.0, w: 2.5, p: 0.75, pt: '3/4W' },
  { inch: '2512', mm: '6332', l: 6.3, w: 3.2, p: 1, pt: '1W' },
];
const TANT = [
  { k: 'A', mm: '3216', l: 3.2, w: 1.6, h: 1.6 },
  { k: 'B', mm: '3528', l: 3.5, w: 2.8, h: 1.9 },
  { k: 'C', mm: '6032', l: 6.0, w: 3.2, h: 2.6 },
  { k: 'D', mm: '7343', l: 7.3, w: 4.3, h: 2.9 },
];
const tidy = x => String(parseFloat(x.toPrecision(4)));
const fmtR = o => o >= 1e6 ? tidy(o / 1e6) + 'MΩ' : o >= 1e3 ? tidy(o / 1e3) + 'kΩ' : tidy(o) + 'Ω';
const fmtC = p => p >= 1e5 ? tidy(p / 1e6) + 'µF' : p >= 1e3 ? tidy(p / 1e3) + 'nF' : tidy(p) + 'pF';
/* 색띠 번호 배열 → 값. 4색이면 [숫자,숫자,곱,오차], 5색이면 [숫자,숫자,숫자,곱,오차] */
function bandValue(b) {
  const digits = b.slice(0, -2).reduce((a, i) => a * 10 + COLORS[i].d, 0);
  return { digits, mult: COLORS[b.at(-2)].m, ohm: +(digits * 10 ** COLORS[b.at(-2)].m).toPrecision(6), tol: COLORS[b.at(-1)].t };
}
/* 저항값 → 색띠 번호 배열 */
function bandsFor(ohm, n) {
  const sig = n - 2;
  let m = Math.floor(Math.log10(ohm) + 1e-9) - sig + 1;
  const d = String(Math.round(ohm / 10 ** m));
  return [...d].map(Number).concat(m < 0 ? (m === -1 ? 10 : 11) : m, n === 4 ? 10 : 1);
}
/* 사람이 적은 저항값(10k, 4.7kΩ, 4K7, 220옴, 1M) → Ω 또는 null */
function readOhm(raw) {
  const s = raw.replace(/[\s,]/g, '').replace(/(Ω|Ω|옴|ohms?)$/i, '').replace(/킬로/, 'k').replace(/메가/, 'M');
  let m = s.match(/^(\d*\.?\d+)([rkm]?)$/i), v;
  if (m) v = +m[1]; else if ((m = s.match(/^(\d+)([rkm])(\d+)$/i))) v = +(m[1] + '.' + m[3]); else return null;
  return v > 0 ? +(v * { '': 1, r: 1, k: 1e3, m: 1e6 }[m[2].toLowerCase()]).toPrecision(9) : null;
}
/* 이 값을 n색띠로 나타낼 수 있으면 색띠 배열, 아니면 null */
function exactBands(ohm, n) {
  const m = Math.floor(Math.log10(ohm) + 1e-9) - n + 3;
  if (m < -2 || m > 9) return null;
  const b = bandsFor(ohm, n);
  return b.length === n && Math.abs(bandValue(b).ohm / ohm - 1) < 1e-6 ? b : null;
}
/* 칩저항 표시 → {ohm, how} 또는 null */
function readSmdR(raw) {
  const s = raw.trim().toUpperCase();
  if (/^0{1,4}$/.test(s)) return { ohm: 0, how: '0은 0Ω 점퍼입니다. 전선처럼 이어 주는 부품입니다.' };
  if (/^\d{3,4}$/.test(s)) {
    const a = s.slice(0, -1), z = +s.at(-1);
    return { ohm: +a * 10 ** z, how: `앞 ${a.length}자리 ${a} 뒤에 0을 ${z}개 붙입니다. ${a}${'0'.repeat(z)}Ω` };
  }
  if (/^(?=.*\d)\d*R\d*$/.test(s) && s.length <= 5) return { ohm: +s.replace('R', '.'), how: 'R은 소수점입니다. R 자리에 점을 찍어 읽습니다.' };
  if (/^\d\d[ZYXABHCDEF]$/.test(s) && +s.slice(0, 2) >= 1 && +s.slice(0, 2) <= 96) {
    const v = E96[+s.slice(0, 2) - 1], k = E96M[s[2]];
    return { ohm: +(v * k).toPrecision(6), how: `숫자 2개+글자는 1% 저항의 번호표입니다. ${s.slice(0, 2)}번은 ${v}, ${s[2]}는 ×${k}입니다.`, e96: true };
  }
  return null;
}
/* 콘덴서 표시(104, 104K, 4R7) 또는 값(0.1uF, 100nF) → {pf, tol, how} 또는 null */
const CTOL = { F: '±1%', G: '±2%', J: '±5%', K: '±10%', M: '±20%', Z: '+80/-20%' };
function readCap(raw) {
  const s = raw.trim().replace(/\s/g, '').replace(/[μµ]/g, 'u');
  let m = s.match(/^(\d*\.?\d+)(u|n|p)f?$/i);
  if (m) { const pf = +(m[1] * { u: 1e6, n: 1e3, p: 1 }[m[2].toLowerCase()]).toPrecision(6); return pf > 0 ? { pf, how: '값을 숫자 코드로 바꿨습니다.' } : null; }
  m = s.toUpperCase().match(/^(\d\d)(\d)([FGJKMZ])?$/);
  if (m && +m[1] > 0) {
    const z = +m[2], pf = +(+m[1] * (z === 9 ? 0.1 : z === 8 ? 0.01 : 10 ** z)).toPrecision(6);
    return { pf, tol: CTOL[m[3]], how: z > 7 ? `끝자리 ${z}는 ×${z === 9 ? '0.1' : '0.01'}입니다.` : `앞 2자리 ${m[1]} 뒤에 0을 ${z}개 붙입니다. ${m[1]}${'0'.repeat(z)}pF` };
  }
  m = s.toUpperCase().match(/^(\d*)R(\d+)([A-Z])?$/);
  if (m) { const pf = +(m[1] + '.' + m[2]); return pf > 0 ? { pf, how: 'R은 소수점입니다. 단위는 pF입니다.' } : null; }
  return null;
}
function capCode(pf) {
  if (pf < 10) return Number.isInteger(pf) ? pf + 'R0' : String(pf).replace('.', 'R');
  const z = Math.floor(Math.log10(pf) + 1e-9) - 1, d = pf / 10 ** z;
  return Math.abs(d - Math.round(d)) < 1e-6 ? `${Math.round(d)}${z}` : null;
}
/* LED 직렬 한 줄 */
const nextE24 = r => { const m = Math.floor(Math.log10(r) + 1e-9) - 1; for (const k of [m, m + 1]) for (const e of E24) { const v = +(e * 10 ** k).toPrecision(4); if (v >= r * 0.9999) return v; } };
const ledR = (v, n, vf, ma) => { const vr = +(v - n * vf).toFixed(6); return vr > 0 ? { vr, r: vr / (ma / 1000) } : { vr }; };
const ledI = (v, n, vf, r) => { const vr = +(v - n * vf).toFixed(6); return vr > 0 ? { vr, ma: vr / r * 1000 } : { vr, ma: 0 }; };
const chipFor = p => SIZES.find(s => s.p >= 0.0625 && s.p >= p * 2);

/* ---------- 그림 ---------- */
const svg = (w, h, body, label) => `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${label}">${body}</svg>`;
const T = (x, y, s, size, fill, extra = '') => `<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" text-anchor="middle" font-weight="700" ${extra}>${s}</text>`;
const LEAD = '#9aa1a6';
const art = {
  axial(b, label = '리드 저항') {
    const five = b.length === 5, body = five ? '#8fc0d6' : '#e3c795';
    const x = five ? [72, 98, 120, 142, 178] : [76, 104, 130, 176];
    return svg(260, 90, `<path d="M0 45H260" stroke="${LEAD}" stroke-width="5"/><path d="M52 23Q52 14 62 14H82Q90 14 94 19H166Q170 14 178 14H198Q208 14 208 23V67Q208 76 198 76H178Q170 76 166 71H94Q90 76 82 76H62Q52 76 52 67Z" fill="${body}" stroke="#0004"/>` +
      b.map((i, k) => { const wide = x[k] < 90 || x[k] > 168; return `<rect x="${x[k] - 6}" y="${wide ? 14.5 : 19.5}" width="12" height="${wide ? 61 : 51}" fill="${COLORS[i].c}" ${i === 9 || i === 11 ? 'stroke="#0005" stroke-width=".7"' : ''}/>`; }).join(''), label);
  },
  bend: () => svg(320, 170, `<rect x="0" y="120" width="320" height="18" fill="#2f6b45"/><path d="M110 62H62Q50 62 50 74V158M210 62H258Q270 62 270 74V158" fill="none" stroke="${LEAD}" stroke-width="8"/><rect x="108" y="40" width="104" height="44" rx="12" fill="#e3c795" stroke="#0004"/><path d="M62 30V44M108 30V44M62 36H108" stroke="#c62f22" stroke-width="3"/><rect x="36" y="2" width="98" height="24" rx="3" fill="#fff"/>${T(85, 20, '0.8mm 이상', 16, '#111')}`, '저항 다리 굽히기. 몸통에서 0.8mm 이상 띄워 굽히고 몸통은 가운데'),
  chipR: code => svg(160, 90, `<rect x="6" y="12" width="148" height="66" rx="3" fill="#d4d8db" stroke="#0004"/><rect x="28" y="12" width="104" height="66" fill="#1b1c1f"/>${T(80, 56, code, code.length > 3 ? 32 : 38, '#fff', 'font-family="Arial,sans-serif"')}`, `칩저항 ${code}`),
  chipC: () => svg(160, 90, `<rect x="6" y="12" width="148" height="66" rx="5" fill="#d4d8db" stroke="#0004"/><rect x="36" y="12" width="88" height="66" fill="#b98a5c"/>`, '칩콘덴서. 글자가 없음'),
  tant: (code = '107', v = 'C') => svg(160, 90, `<rect x="0" y="30" width="160" height="30" fill="#c6cbcf"/><rect x="10" y="8" width="140" height="74" rx="4" fill="#e9b13a" stroke="#0005"/><rect x="10" y="8" width="26" height="74" rx="4" fill="#5a3410"/>${T(94, 46, code, 30, '#3a2208', 'font-family="Arial,sans-serif"')}${T(94, 72, v, 22, '#3a2208', 'font-family="Arial,sans-serif"')}`, `칩 탄탈콘덴서 ${code}${v}. 줄이 있는 왼쪽이 플러스`),
  smdE: (c = '100', v = '16V') => svg(160, 130, `<rect x="4" y="57" width="152" height="16" fill="#c6cbcf"/><path d="M36 9H142V121H36L20 105V25Z" fill="#26282b"/><circle cx="82" cy="65" r="51" fill="#dfe3e6"/><path d="M109 21.700A51 51 0 0 1 109 108.300Z" fill="#17181a"/>${T(70, 64, c, 25, '#17181a', 'font-family="Arial,sans-serif"')}${T(70, 88, v, 20, '#17181a', 'font-family="Arial,sans-serif"')}`, `칩 전해콘덴서 ${c}µF ${v}. 검은 칠이 있는 오른쪽이 마이너스`),
  dipE: (c = '100µF', v = '25V') => svg(130, 190, `<path d="M45 120V186" stroke="${LEAD}" stroke-width="5"/><path d="M85 120V160" stroke="${LEAD}" stroke-width="5"/><rect x="22" y="8" width="86" height="118" rx="7" fill="#22345c"/><rect x="82" y="8" width="20" height="118" fill="#d9dee6"/>${[30, 58, 86, 112].map(y => `<path d="M87 ${y}H97" stroke="#22345c" stroke-width="5"/>`).join('')}${T(52, 62, c, 17, '#fff')}${T(52, 88, v, 17, '#fff')}`, `리드 전해콘덴서 ${c} ${v}. 흰 줄과 짧은 다리가 마이너스`),
  dipT: () => svg(130, 190, `<path d="M45 100V186" stroke="${LEAD}" stroke-width="5"/><path d="M85 100V160" stroke="${LEAD}" stroke-width="5"/><path d="M65 12C100 12 114 46 108 78C104 106 90 122 65 122C40 122 26 106 22 78C16 46 30 12 65 12Z" fill="#dd9a2b" stroke="#0004"/>${T(66, 58, '10', 24, '#3a2208')}${T(66, 82, '25V', 18, '#3a2208')}${T(42, 106, '+', 28, '#3a2208')}`, '리드 탄탈콘덴서. +표시와 긴 다리가 플러스'),
  dipC: (code = '104') => svg(130, 190, `<path d="M45 90V180M85 90V180" stroke="${LEAD}" stroke-width="5"/><ellipse cx="65" cy="66" rx="48" ry="46" fill="#d9772f" stroke="#0004"/>${T(65, 76, code, 30, '#2b1405')}`, `세라믹콘덴서 ${code}`),
  smdL: () => svg(160, 110, `<rect x="4" y="22" width="152" height="66" fill="#c6cbcf"/><path d="M18 8H142V102H32L18 88Z" fill="#f4f4ef" stroke="#0005"/><rect x="36" y="22" width="90" height="66" rx="12" fill="#f3cf3b"/>`, '칩 LED. 모서리가 깎인 표시가 있음'),
  dipL: () => svg(130, 190, `<path d="M48 110V186" stroke="${LEAD}" stroke-width="5"/><path d="M84 110V160" stroke="${LEAD}" stroke-width="5"/><path d="M34 100V46A31 34 0 0 1 96 46V100Z" fill="#e2362c"/><path d="M25 98H96V114H25Z" fill="#b92a22"/>`, '리드 LED. 긴 다리가 플러스, 납작한 면이 마이너스'),
};
/* 극성 그림에 +(빨강)와 −(파랑) 표시를 붙인다. 연습 문제에는 답이 보이므로 붙이지 않은 art를 쓴다 */
const badge = (x, y, plus) => `<circle cx="${x}" cy="${y}" r="15" fill="${plus ? '#c62f22' : '#2458b8'}" stroke="#fff" stroke-width="2"/><path d="M${x - 8} ${y}H${x + 8}${plus ? `M${x} ${y - 8}V${y + 8}` : ''}" stroke="#fff" stroke-width="4.5"/>`;
const withPol = (s, box, plus, minus) => s.replace(/viewBox="[^"]*"/, `viewBox="${box}"`).replace('</svg>', badge(...plus, true) + badge(...minus, false) + '</svg>');
const pol = {
  tant: () => withPol(art.tant(), '-36 0 232 90', [-18, 45], [178, 45]),
  smdE: () => withPol(art.smdE(), '-36 0 232 130', [-18, 65], [178, 65]),
  smdL: () => withPol(art.smdL(), '-36 0 232 110', [178, 55], [-18, 55]),
  dipT: () => withPol(art.dipT(), '0 0 130 222', [45, 204], [85, 180]),
  dipE: () => withPol(art.dipE(), '0 0 130 222', [45, 204], [85, 180]),
  dipL: () => withPol(art.dipL(), '0 0 130 222', [48, 204], [84, 180]),
};
if (typeof module !== 'undefined') module.exports = { COLORS, E96, SIZES, bandValue, bandsFor, readOhm, exactBands, readSmdR, readCap, capCode, nextE24, ledR, ledI, chipFor, fmtR, fmtC };
