import type { Metadata } from "next";
import { fetchCategories, searchProducts } from "@/lib/api";
import { SearchPage } from "@/components/pages/Search/SearchPage";
import { absoluteUrl } from "@/lib/site";
import type { SearchSortOption } from "@/types/models";

export const metadata: Metadata = {
  title: "검색",
  description: "다이어트 보조제를 성분과 후기로 검색해보세요.",
  alternates: { canonical: absoluteUrl("/search") },
  // 검색어 조합이 무한하므로 색인하지 않되 링크는 따라가게 둔다.
  robots: { index: false, follow: true },
};

interface PageProps {
  searchParams: Promise<{
    word?: string;
    /** 해시태그 이름('#' 없이). word 가 없을 때 '#태그' 검색어로 바꿔 쓴다. */
    tag?: string;
    sort?: string;
    page?: string;
  }>;
}

function normalizeSort(sort: string | undefined): SearchSortOption {
  return sort === "review_desc" || sort === "rating_desc" || sort === "created_desc" ? sort : "monthly_rank";
}

export default async function Page({ searchParams }: PageProps) {
  const params = await searchParams;
  const tag = params.tag?.trim().replace(/^#+/, "") ?? "";
  const word = params.word?.trim() || (tag ? `#${tag}` : "");

  if (!word) {
    return <SearchPage />;
  }

  const pageNumber = params.page ? Number(params.page) : undefined;
  const { results, count } = await searchProducts({
    word,
    sort: normalizeSort(params.sort),
    page: Number.isFinite(pageNumber) && pageNumber! > 0 ? pageNumber : 1,
  });

  const recommendedKeywords = results.length === 0
    ? [...new Set((await fetchCategories()).flatMap((category) =>
        category.middleCategories.flatMap((middle) => middle.smallCategories),
      ))]
    : [];

  return <SearchPage initialWord={word} results={results} totalCount={count} initialSort={normalizeSort(params.sort)} recommendedKeywords={recommendedKeywords} />;
}
