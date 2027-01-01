import { CURRENCIES } from "@/lib/money";

export function CurrencyOptions() {
  return CURRENCIES.map(({ code, name }) => (
    <option key={code} value={code}>
      {code} – {name}
    </option>
  ));
}
