function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const channel = parseInt(hex.slice(i, i + 2), 16) / 255;
    return channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

const DARK_TEXT = "#45494d";

/** Dark grey or white, whichever is easier to read on `background`. */
export function readableTextOn(background: string): string {
  const bg = luminance(background);
  const darkContrast = (bg + 0.05) / (luminance(DARK_TEXT) + 0.05);
  const whiteContrast = 1.05 / (bg + 0.05);
  return darkContrast >= whiteContrast ? DARK_TEXT : "#ffffff";
}
