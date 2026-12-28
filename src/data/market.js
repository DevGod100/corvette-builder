// Israeli market data. Every figure carries its source and the date it was read.
// Asking prices are what sellers ask, not what buyers pay.
export const AS_OF = '2026-12-28';

export const SOURCES = {
  yad2: { name: 'Yad2', url: 'https://www.yad2.co.il/vehicles/cars?manufacturer=52&model=10781', note: '69 Corvette results read 28 Dec 2026' },
  ad: { name: 'ad.co.il', url: 'https://www.ad.co.il/car?sp261=13891&sp262=14152', note: '11 listings, several look old' },
  icar: { name: 'iCar price list', url: 'https://www.icar.co.il/מחירון_רכב/מחירון_שברולט_קורבט/', note: 'Official 2026 list price' },
  carzone: { name: 'Carzone', url: 'https://www.carzone.co.il/Chevrolet/Corvette/2026', note: 'Running costs and 2026 sales' },
  gma: { name: 'GM Authority', url: 'https://gmauthority.com/blog/2026/04/here-is-2027-corvette-stingray-pricing-with-options-and-packages/', note: '2027 US option prices, effective Nov 2026' },
  guide: { name: 'GM 2027 order guide', url: 'https://www.corvetteblogger.com/docs/2027CorvetteOrderGuide.pdf', note: 'Published 10 Apr 2026' },
};

// Official new-car list prices in Israel (iCar, 2026 model year).
export const IL_LIST = [
  { trim: 'Stingray Coupe 2LT', price: 830000, src: 'icar' },
  { trim: 'Stingray Convertible 2LT', price: 860000, src: 'icar' },
];

// Yearly running costs published by Carzone for a 2026 Corvette, 15,000 km a year.
export const RUNNING = { fuel: 14189, insurance: 41300, licence: 4200, km: 15000, kmPerL: 7.4, src: 'carzone' };

// [year, version, body, owners ("yad"), asking price ₪, seller]. Priced Yad2 ads only.
// Left out: a 2023 at ₪9,999 (a placeholder price) and repeat ads from the same seller.
export const LISTINGS = [
  [1987, '5.7 Auto', 'coupe', 2, 100000, 'Private'],
  [1987, '5.7 Auto', 'coupe', 5, 78000, 'Private'],
  [1987, '5.7 Auto', 'coupe', 1, 95000, 'Private'],
  [1992, '5.7 Auto', 'coupe', 1, 130000, 'Private'],
  [2014, '6.2 Coupe (437 hp)', 'coupe', 5, 350000, 'Private'],
  [2015, 'Stingray 1LT', 'coupe', 2, 279000, 'Waked Motors'],
  [2018, 'Stingray 1LT', 'coupe', 2, 379000, 'Icon Motors'],
  [2020, 'Z06 2LZ (listed as 630 hp)', 'coupe', 1, 680000, 'Trade In Rimon'],
  [2021, 'Stingray LT', 'coupe', 3, 425000, 'Private'],
  [2021, 'Stingray 2LT', 'coupe', 3, 420000, 'Private'],
  [2021, 'Stingray 1LT', 'coupe', 2, 429000, 'Private'],
  [2021, 'Stingray 2LT', 'coupe', 1, 419000, 'Private'],
  [2021, 'Stingray 1LT', 'coupe', 3, 400000, 'Auto Gallery'],
  [2021, 'Stingray 2LT', 'coupe', 5, 415000, 'Gallery Motors'],
  [2021, 'Stingray 2LT', 'coupe', 5, 425000, 'Gallery Motors'],
  [2021, 'Stingray 2LT', 'coupe', 4, 435000, 'ATAR CAR'],
  [2021, 'Stingray LT', 'coupe', 4, 398000, 'Bavarian Motors'],
  [2021, 'Stingray 3LT Z51', 'coupe', 3, 400000, 'Suleiman Car'],
  [2022, 'Stingray 1LT', 'coupe', 3, 409000, 'NFT Center'],
  [2022, 'Stingray 2LT Z51', 'coupe', 3, 439900, 'Adir Car Premium'],
  [2023, 'Stingray 2LT Z51', 'coupe', 2, 465000, 'Private'],
  [2024, 'Stingray 2LT', 'coupe', 2, 560000, 'Private'],
  [2024, 'Stingray 2LT', 'coupe', 3, 499000, 'Imperium Car'],
  [2024, 'Stingray 2LT', 'coupe', 3, 575000, 'Bavarian Motors'],
  [2024, 'Stingray 1LT', 'convertible', 5, 489999, 'Gallery Motors'],
  [2025, 'Stingray (listed as ZL1)', 'coupe', 1, 800000, 'Private'],
  [2025, 'Stingray 1LT', 'convertible', 1, 515000, 'Samer Cars'],
  [2026, 'Stingray 2LT', 'convertible', 0, 585000, 'Express Premium Car'],
  [2026, 'Stingray 1LT', 'coupe', 2, 580000, 'Private'],
  [2026, 'Stingray 1LT', 'convertible', 0, 539000, 'G.N Motors'],
  [2026, 'Stingray 2LT Z51', 'convertible', 0, 538000, 'Trade In Holon'],
  [2026, 'Stingray 1LT Z51', 'coupe', 0, 555000, 'Avihai Pines Cars'],
  [2026, 'Stingray 1LT', 'coupe', 0, 680000, 'Bavarian Motors'],
  [2026, 'Stingray 1LT', 'convertible', 1, 529000, 'GTVX Motors'],
  [2026, 'Stingray 3LT Z51', 'coupe', 0, 699000, 'Super Jeep'],
  [2026, 'Stingray 1LT', 'coupe', 1, 549000, 'Royal Car'],
  [2026, 'Stingray 1LT', 'coupe', 0, 499000, 'Shilat Auto Group'],
  [2026, 'Stingray 1LT', 'coupe', 0, 529000, 'L.G Motors'],
  [2026, 'Stingray 1LT', 'convertible', 0, 629000, 'Liv Motors'],
  [2026, 'Z06 1LZ', 'coupe', 0, 820000, 'Maron Auto Group'],
  [2026, 'Z06', 'coupe', 0, 859000, 'Maron Auto Group'],
  [2026, 'Grand Sport 3LT', 'coupe', 0, 725000, 'Maron Auto Group'],
  [2027, 'Stingray 2LT Z51', 'convertible', 0, 599000, 'California Motors'],
].map(([year, version, body, hand, price, seller]) => ({ year, version, body, hand, price, seller, src: 'yad2' }));

const median = a => { const s = [...a].sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
export const family = v => /ZR1X/.test(v) ? 'zr1x' : /ZR1/.test(v) ? 'zr1' : /Z06/.test(v) ? 'z06' : /Grand Sport X/.test(v) ? 'gsx' : /Grand Sport/.test(v) ? 'gs' : /E-Ray/.test(v) ? 'eray' : 'stingray';

/** Comparable asking prices for a model year and version family, widening one year at a time. */
export function comps(year, fam) {
  const pool = LISTINGS.filter(l => family(l.version) === fam);
  for (let w = 0; w <= 2; w++) {
    const hit = pool.filter(l => Math.abs(l.year - year) <= w);
    if (hit.length) { const p = hit.map(l => l.price); return { list: hit, n: hit.length, span: w, median: median(p), min: Math.min(...p), max: Math.max(...p) }; }
  }
  return null;
}
