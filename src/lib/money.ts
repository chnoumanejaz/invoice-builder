export interface Currency {
  code: string;
  name: string;
  symbol: string;
  decimals: number;
}

const c = (code: string, name: string, symbol: string, decimals = 2): Currency => ({
  code,
  name,
  symbol,
  decimals,
});

// Every symbol here exists in the bundled Lato font. Currencies whose symbol
// does not (such as the rouble) use their code instead.
export const CURRENCIES: Currency[] = [
  c("USD", "US Dollar", "$"),
  c("EUR", "Euro", "€"),
  c("GBP", "British Pound", "£"),
  c("AUD", "Australian Dollar", "A$"),
  c("CAD", "Canadian Dollar", "C$"),
  c("NZD", "New Zealand Dollar", "NZ$"),
  c("AED", "UAE Dirham", "AED"),
  c("BDT", "Bangladeshi Taka", "BDT"),
  c("BRL", "Brazilian Real", "R$"),
  c("CHF", "Swiss Franc", "CHF"),
  c("CNY", "Chinese Yuan", "CN¥"),
  c("CZK", "Czech Koruna", "Kč"),
  c("DKK", "Danish Krone", "DKK"),
  c("EGP", "Egyptian Pound", "EGP"),
  c("HKD", "Hong Kong Dollar", "HK$"),
  c("IDR", "Indonesian Rupiah", "Rp"),
  c("ILS", "Israeli Shekel", "₪"),
  c("INR", "Indian Rupee", "₹"),
  c("JPY", "Japanese Yen", "¥", 0),
  c("KES", "Kenyan Shilling", "KES"),
  c("KRW", "South Korean Won", "₩", 0),
  c("KWD", "Kuwaiti Dinar", "KWD", 3),
  c("LKR", "Sri Lankan Rupee", "LKR"),
  c("MXN", "Mexican Peso", "MX$"),
  c("MYR", "Malaysian Ringgit", "RM"),
  c("NGN", "Nigerian Naira", "₦"),
  c("NOK", "Norwegian Krone", "NOK"),
  c("PHP", "Philippine Peso", "₱"),
  c("PKR", "Pakistani Rupee", "Rs"),
  c("PLN", "Polish Zloty", "zł"),
  c("QAR", "Qatari Riyal", "QAR"),
  c("RON", "Romanian Leu", "RON"),
  c("RUB", "Russian Rouble", "RUB"),
  c("SAR", "Saudi Riyal", "SAR"),
  c("SEK", "Swedish Krona", "SEK"),
  c("SGD", "Singapore Dollar", "S$"),
  c("THB", "Thai Baht", "฿"),
  c("TRY", "Turkish Lira", "₺"),
  c("TWD", "New Taiwan Dollar", "NT$"),
  c("UAH", "Ukrainian Hryvnia", "₴"),
  c("VND", "Vietnamese Dong", "₫", 0),
  c("ZAR", "South African Rand", "R"),
];

const BY_CODE = new Map(CURRENCIES.map((currency) => [currency.code, currency]));

export function getCurrency(code: string): Currency {
  return BY_CODE.get(code) ?? { code, name: code, symbol: code, decimals: 2 };
}

/** Rounds half away from zero, absorbing float noise such as 1.005 * 100. */
export function roundTo(value: number, decimals: number): number {
  const factor = 10 ** decimals;
  const scaled = Math.abs(value) * factor;
  return (Math.sign(value) * Math.round(scaled * (1 + 1e-12))) / factor || 0;
}

function group(value: number, minDecimals: number, maxDecimals: number): string {
  return new Intl.NumberFormat("en-US", {
    minimumFractionDigits: minDecimals,
    maximumFractionDigits: maxDecimals,
  }).format(value);
}

/** `$ 1,200.00`, matching the spacing used on the invoice. */
export function formatMoney(value: number, code: string): string {
  const { symbol, decimals } = getCurrency(code);
  const rounded = roundTo(value, decimals);
  return `${rounded < 0 ? "-" : ""}${symbol} ${group(Math.abs(rounded), decimals, decimals)}`;
}

/**
 * Unit price as printed on an invoice: extra decimals are cut off, not rounded,
 * so 41.6666 prints as 41.66. Totals still use the full price.
 */
export function formatUnitPrice(value: number, code: string): string {
  const { symbol, decimals } = getCurrency(code);
  const factor = 10 ** decimals;
  // The nudge keeps exact prices exact: 1.15 * 100 is 114.99999999999999.
  const cut = Math.floor(value * factor * (1 + 1e-12)) / factor;
  return `${symbol} ${group(cut, decimals, decimals)}`;
}

/** Unit price as entered, for use inside the app. */
export function formatExactPrice(value: number, code: string): string {
  const { symbol, decimals } = getCurrency(code);
  return `${symbol} ${group(roundTo(value, 4), decimals, Math.max(4, decimals))}`;
}

export function formatNumber(value: number): string {
  return group(roundTo(value, 4), 0, 4);
}

/**
 * Parses what people type into number fields: `1,234.50`, `1.234,50`, `13,5`.
 * Returns null when the text is not a number.
 */
export function parseNumber(text: string): number | null {
  let value = text.replace(/[\s\u00a0]/g, "");
  if (value === "") return 0;
  const comma = value.lastIndexOf(",");
  const dot = value.lastIndexOf(".");
  if (comma > -1 && dot > -1) {
    const thousands = comma > dot ? "." : ",";
    value = value.split(thousands).join("").replace(",", ".");
  } else if (comma > -1) {
    const isThousands = /^-?\d{1,3}(,\d{3})+$/.test(value);
    value = isThousands ? value.split(",").join("") : value.replace(",", ".");
  }
  if (!/^-?(\d+\.?\d*|\.\d+)$/.test(value)) return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}
