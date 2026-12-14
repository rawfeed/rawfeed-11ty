import dateLocales from "./datelang.json" with { type: "json" };
import { defaultLang } from "./languages.mjs";

export function localizedDate(value, locale = defaultLang, format) {
  if (!value) return "[datelang: no date]";
  const date = new Date(value);
  if (isNaN(date)) return "[datelang: invalid date]";
  const key =
    Object.keys(dateLocales).find(
      (key) => key.replace("_", "-").toLowerCase() === locale,
    ) ||
    Object.keys(dateLocales).find(
      (key) => key.split("_")[0] === locale.split("-")[0],
    );
  const settings = dateLocales[key] || dateLocales.en_US;
  const month = date.getUTCMonth() + 1;
  const values = {
    Y: date.getUTCFullYear(),
    m: String(month).padStart(2, "0"),
    d: String(date.getUTCDate()).padStart(2, "0"),
    b: settings.months_short[month],
    B: settings.months_full[month],
  };
  return (format || settings.format).replace(
    /%([YmdbB])/g,
    (_, token) => values[token],
  );
}
