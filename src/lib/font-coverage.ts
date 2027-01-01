import type { InvoiceView } from "./invoice-view";

/** Unicode ranges (hex) present in both bundled Lato weights. */
const LATO_RANGES = `
  0 20-7e a0-36f 374-375 37a-37e 384-38a 38c 38e-3a1 3a3-3ce 3d0-486 488-513 e3f 1d00-1dca
  1dfe-1e9b 1e9e 1ea0-1ef9 1f00-1f15 1f18-1f1d 1f20-1f45 1f48-1f4d 1f50-1f57 1f59 1f5b
  1f5d 1f5f-1f7d 1f80-1fb4 1fb6-1fc4 1fc6-1fd3 1fd6-1fdb 1fdd-1fef 1ff2-1ff4 1ff6-1ffe
  2000-2010 2012-2022 2026 202f-2030 2032-2034 2039-203a 203c-203e 2044 205e-205f
  2070-2071 2074-2094 20a0-20b5 20b8-20ba 20dd 2105 2113 2116-2117 2120 2122 2126 212e
  2132 214d-214e 2153-215f 2183-2184 2190-2199 21a8 2202 220f 2211-2212 2215 2219-221a
  221e-221f 2229 222b 2248 2260-2261 2264-2265 2302 2310 2320-2321 2460-2473 24ea-24f4
  24ff-2500 2502 250c 2510 2514 2518 25a1 25aa-25ab 25ca-25cc 25cf 25e6 2600 263c 2669
  2776-277f 2c60-2c6c 2c74-2c77 2e17 a717-a71a a720-a721 f8ff fb00-fb04 fe20-fe23 feff
`
  .trim()
  .split(/\s+/)
  .map((range) => range.split("-").map((hex) => parseInt(hex, 16)))
  .map(([from, to = from]) => [from, to]);

const isIgnorable = (char: string) => /[\s\p{Cc}\p{Cf}\p{Variation_Selector}]/u.test(char);

/**
 * Characters the PDF font cannot draw. The PDF would silently leave them out,
 * while the browser preview borrows another font, so the editor warns instead.
 */
export function unprintableCharacters(view: InvoiceView): string[] {
  const text = [
    view.senderName,
    view.heading,
    view.taxLabel,
    ...[view.from, view.to].flatMap((party) => [...party.lines, ...party.details]),
    ...view.rows.flatMap((row) => [row.name, row.description]),
    ...view.summary.map((row) => row.label),
    ...view.blocks.map((block) => block.body),
  ].join("");
  return [...new Set(text)].filter((char) => {
    const code = char.codePointAt(0) ?? 0;
    return !isIgnorable(char) && !LATO_RANGES.some(([from, to]) => code >= from && code <= to);
  });
}
