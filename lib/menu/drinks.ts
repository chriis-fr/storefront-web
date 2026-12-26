// One drink, one row: turns the many ways a till spells a drink and its size
// ("GLENFIDICH 12YRS TOT", "Glenfiddich 12yrs 750ml", "Martel VS (1 litre)", "JD 1L")
// into a canonical drink name plus a size, so every bottle appears once on the menu
// with all its sizes and prices side by side.

export type DrinkSize = { label: string | undefined; order: number };
export type CanonicalDrink = { key: string; name: string; size: DrinkSize };

/** Brand and spelling fixes, applied in order to the name with its size removed. */
const ALIASES: Array<[RegExp, string]> = [
  [/\bglen ?fid+ich\b|\bglenfidich\b/gi, 'Glenfiddich'],
  [/\bhennes+e?y\b/gi, 'Hennessy'],
  [/\bmartell?\b/gi, 'Martell'],
  [/\babsolute?\b/gi, 'Absolut'],
  [/\bba[rc]+adi\b/gi, 'Bacardi'],
  [/\bjag+er?meister\b/gi, 'Jägermeister'],
  [/\bmy(re|er)s'?s?\b/gi, "Myers's"],
  [/\bjd\b/gi, "Jack Daniel's"],
  [/\bjack daniels?'?s?\b/gi, "Jack Daniel's"],
  [/\b(?:jw|johnnie walker)? ?(black|red|blue|gold|green) label\b/gi, 'Johnnie Walker $1 Label'],
  [/\bble label\b/gi, 'Johnnie Walker Blue Label'],
  [/\b(?:(?:jw|johnnie walker) )?double black\b/gi, 'Johnnie Walker Double Black'],
  [/\bjw blonde\b/gi, 'Johnnie Walker Blonde'],
  [/\bjw gold reserve\b/gi, 'Johnnie Walker Gold Label Reserve'],
  [/\bjw gold\b/gi, 'Johnnie Walker Gold'],
  [/\btonnic\b/gi, 'Tonic'],
  [/\bjourbert\b/gi, 'Joubert'],
  [/\bjacob greek\b/gi, 'Jacob Creek'],
  [/\bbal+ent[ia]ne?'?s?\b/gi, "Ballantine's"],
  [/\bdon ?julio\b/gi, 'Don Julio'],
  [/\bres[pu]osado\b/gi, 'Reposado'],
  [/\btur?sker\b/gi, 'Tusker'],
  [/\bbeefeaters?\b/gi, 'Beefeater'],
  [/\bbombay saph+ire\b/gi, 'Bombay Sapphire'],
  [/\btanquer+a?y\b|\btanquerry\b/gi, 'Tanqueray'],
  [/\bgrant'?s?\b/gi, "Grant's"],
  [/\bgordon'?s?\b/gi, "Gordon's"],
  [/\bhendrick'?s?\b/gi, "Hendrick's"],
  [/\bgilbey'?s?\b/gi, "Gilbey's"],
  [/\bsheridan'?s?\b/gi, "Sheridan's"],
  [/\bcamino ?silver\b/gi, 'Camino Silver'],
  [/\bketel(?: one)?\b/gi, 'Ketel One'],
  [/\bchivas(?: regal)?\b/gi, 'Chivas Regal'],
  [/\bgrand ?marni?e?re?\b/gi, 'Grand Marnier'],
  [/\bguin+es+\b/gi, 'Guinness'],
  [/\bdesparado\b/gi, 'Desperados'],
  [/\bsavannah\b/gi, 'Savanna'],
  [/\bmonkey shoulder\b/gi, 'Monkey Shoulder'],
  [/\bcaipriska\b/gi, 'Caipiroska'],
  [/\bdaquiri\b/gi, 'Daiquiri'],
  [/\bsubnrise\b/gi, 'Sunrise'],
  [/\bpinklady\b/gi, 'Pink Lady'],
  [/\bjaggerbomb\b/gi, 'Jägerbomb'],
  [/\bcarbenet\b/gi, 'Cabernet'],
  [/\bcardonnay\b/gi, 'Chardonnay'],
  [/\bgricio\b/gi, 'Grigio'],
  [/\btrebiano\b/gi, 'Trebbiano'],
  [/\b(\d+) ?y(?:rs?|ears?)?\b/gi, '$1 yrs'],
  [/\bbushmills?\b/gi, 'Bushmills'],
  [/\bk\.? ?o\b(?: classic)?/gi, 'KO'],
  [/\bjack d(?:aniel'?s?)? single b(?:arrel)?\b/gi, "Jack Daniel's Single Barrel"],
  [/\br[eé]my martins?\b/gi, 'Rémy Martin'],
  [/\bsnapp?\b/gi, 'Snapp'],
  [/\bwhite (?:cap )?crisp\b/gi, 'White Cap Crisp'],
  [/\bj ?& ?b(?: rare)?\b/gi, 'J&B Rare'],
  [/\btq\b/gi, 'Tanqueray'],
  [/\brungpar\b|\brangpur\b/gi, 'Rangpur'],
  [/\b(balozi|pilsner|white cap) lager\b/gi, '$1'],
  [/\bchateau frand\b/gi, 'Chateau Grand'],
  [/\bjameson black barr?ell?\b|\bj\.? ?black barr?ell?\b|\bblack barr?ell?\b/gi, 'Jameson Black Barrel'],
];

/** Size words, longest first. Each returns the label shown and a sort order (smallest first). */
const SIZES: Array<[RegExp, (m: RegExpMatchArray) => DrinkSize]> = [
  [/\(?\b(tots?\d*|shots?)\b\)?/i, () => ({ label: 'Tot', order: 0 })],
  [/\bglass\b/i, () => ({ label: 'Glass', order: 1 })],
  [/\(?(\d+(?:\.\d+)?)\s*(ml|cl)\b\)?/i, (m) => {
    const ml = Number(m[1]) * (m[2].toLowerCase() === 'cl' ? 10 : 1);
    return { label: `${ml} ml`, order: ml };
  }],
  [/\(?\b(\d+(?:\.\d+)?)\s*(l|lt|ltr|ltrs|litre|litres|liter|liters)\b\)?/i, (m) => {
    const l = Number(m[1]);
    return { label: `${l} L`, order: l * 1000 };
  }],
  [/\bcan\b/i, () => ({ label: 'Can', order: 330 })],
  [/\(?\bsmall\b\)?/i, () => ({ label: 'Small', order: 300 })],
  [/\(?\b(big|large|kubwa)\b\)?/i, () => ({ label: 'Large', order: 1000 })],
  [/\bbucket\b/i, () => ({ label: 'Bucket', order: 9000 })],
];
/** Container words that carry no size of their own once a size is known. */
const NOISE = /\b(pet|plastic|bottle)\b/gi;

const SMALL = new Set(['and', 'or', 'of', 'with', 'de', 'la', 'le', 'del', 'by']);
const KEEP_UPPER = /^(XO|VS|VSOP|XR|IPA|KWV|J&B|KO|K\.O|II|III|IV|JD|JW|BBQ)$/i;

function titleCase(s: string): string {
  return s.split(' ').map((w, i) => {
    if (!w) return w;
    if (KEEP_UPPER.test(w)) return w.toUpperCase();
    if (i > 0 && SMALL.has(w.toLowerCase())) return w.toLowerCase();
    if (/[a-z]/.test(w) && /[A-Z]/.test(w.slice(1))) return w; // already mixed case: McCallum, KWV-style
    return w.charAt(0).toUpperCase() + w.slice(1).toLowerCase();
  }).join(' ');
}

/** "GLENFIDICH 12YRS TOT" → { name: "Glenfiddich 12 yrs", size: Tot, key: "glenfiddich 12 yrs" }. */
export function canonicalDrink(raw: string): CanonicalDrink {
  // "VAT 69350ML" is Vat 69 in a 350 ml bottle.
  let s = ` ${raw.replace(/\bvat ?69 ?(?=\d)/i, 'Vat 69 ').replace(/\s+/g, ' ').trim()} `;
  let size: DrinkSize = { label: undefined, order: 500 };
  for (const [re, make] of SIZES) {
    const m = s.match(re);
    if (m) { size = make(m); s = s.replace(re, ' '); break; }
  }
  // A second size word (e.g. "Can 500ml") only removes itself; the first one wins.
  for (const [re] of SIZES) s = s.replace(re, ' ');
  s = s.replace(NOISE, ' ').replace(/[()]/g, ' ').replace(/\s*[-–,.&+]\s*$/g, ' ').replace(/\s+/g, ' ').trim();
  for (const [re, to] of ALIASES) s = s.replace(re, to);
  const name = titleCase(s.replace(/\s+/g, ' ').trim());
  const key = name.toLowerCase().replace(/['’`]/g, '').replace(/[^a-z0-9äöüé]+/g, ' ').trim();
  return { key, name, size };
}
