export const DAISO_BIG_CATEGORY = "다이소 제품";
export const DAISO_PREVIEW_COUNT = 10;

export function normalizeSearchKeyword(word: string): string {
  const trimmed = word.trim();
  return ["다이소", "다이소몰", "다이소제품", "daiso", "daisomall"].includes(
    trimmed.replace(/\s/g, "").toLowerCase(),
  ) ? "다이소" : trimmed;
}

/**
 * 검색어가 '#'으로 시작하면 해시태그 이름을, 아니면 null을 돌려준다.
 * 검색 API의 tag 파라미터는 '#' 없이 이름만 받는다. 앱(utils/search.ts)과 같은 규칙.
 */
export function parseHashtagQuery(query: string): string | null {
  const trimmed = query.trim();
  if (!trimmed.startsWith("#")) return null;
  const name = trimmed.replace(/^#+/, "").trim();
  return name || null;
}
