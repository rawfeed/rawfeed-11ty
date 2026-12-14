import { language } from "../config/settings.mjs";

const defaultLang = (language.default || "en-US").toLowerCase();
const languages = new Map();
for (const item of [defaultLang, ...(language.available || [])]) {
  const code = (typeof item === "string" ? item : item.code).toLowerCase();
  const bcp47 = Intl.getCanonicalLocales(code)[0];
  const names = new Intl.DisplayNames([bcp47], { type: "language" });
  const label = item.name || names.of(bcp47);
  languages.set(code, { code, bcp47, og: bcp47.replace("-", "_"), label });
}
const codes = [...languages.keys()];
const prefix = (code) => (code === defaultLang ? "" : "/" + code);

export { defaultLang, languages, codes, prefix };
