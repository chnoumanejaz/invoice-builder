/** Measurements (points) and colors shared by the preview and the PDF. */
export const THEME = {
  pageWidth: { LETTER: 612, A4: 595.28 },
  pageHeight: { LETTER: 792, A4: 841.89 },
  margin: 22,
  text: "#000000",
  muted: "#4b5156",
  rule: "#dcdfe2",
  size: { heading: 26, sender: 16, summaryTitle: 13, body: 11.4, small: 9.6 },
  logo: { maxWidth: 190, maxHeight: 64 },
  summaryWidth: 187,
} as const;

/** The bar chart icon in the summary band: [x, y, width, height]. */
export const CHART_ICON = {
  viewBox: "0 0 26 20",
  width: 26,
  height: 20,
  bars: [
    [0, 0, 2, 20],
    [0, 18, 26, 2],
    [5, 10, 3, 6.5],
    [10, 3, 3, 13.5],
    [14.5, 6.5, 3, 10],
    [19.5, 1.5, 3, 15],
  ],
} as const;
