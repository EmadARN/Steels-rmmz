import { en, type Dict } from "./en";
import { fa } from "./fa";
import { zhCN } from "./zh-CN";
import type { Locale } from "./config";

export * from "./config";
const DICTS: Record<Locale, Dict> = { en, fa, "zh-CN": zhCN };
export function getDict(locale: Locale): Dict {
  return DICTS[locale];
}
