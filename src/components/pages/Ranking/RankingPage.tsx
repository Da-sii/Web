"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useWindowVirtualizer } from "@tanstack/react-virtual";
import { IconClock, IconArrowBackUp } from "@tabler/icons-react";
import { cn } from "@/lib/utils";
import { fetchRanking } from "@/lib/api";
import { Skeleton } from "@/components/ui/skeleton";
import { RankingItem } from "./components/RankingItem";
import type { RankingCategoryItem, RankingTab, RankingProduct } from "@/types/models";

function formatAsOf(value: string) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Seoul", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", hourCycle: "h23",
  }).formatToParts(new Date(value));
  const part = (type: string) => parts.find((item) => item.type === type)?.value ?? "";
  return `${part("month")}.${part("day")} ${part("hour")}:${part("minute")}`;
}

interface RankingPageProps {
  initialProducts: RankingProduct[];
  initialPeriod: RankingTab;
  initialHasNext?: boolean;
  initialAsOf: string;
  categories: RankingCategoryItem[];
}

export function RankingPage({ initialProducts, initialPeriod, initialHasNext = false, initialAsOf, categories }: RankingPageProps) {
  const [period, setPeriod] = useState<RankingTab>(initialPeriod);
  const [activeCategory, setActiveCategory] = useState<string | undefined>(undefined);
  const [products, setProducts] = useState<RankingProduct[]>(initialProducts);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasNext, setHasNext] = useState(initialHasNext);
  const [page, setPage] = useState(1);
  const [asOf, setAsOf] = useState(initialAsOf);
  const requestId = useRef(0);
  const loadingMoreRef = useRef(false);
  const listRef = useRef<HTMLUListElement>(null);
  const [scrollMargin, setScrollMargin] = useState(0);

  const measureScrollMargin = useCallback(() => {
    const list = listRef.current;
    if (!list) return;
    const top = list.getBoundingClientRect().top + window.scrollY;
    setScrollMargin((previous) => Math.abs(previous - top) < 1 ? previous : top);
  }, []);

  useEffect(() => {
    measureScrollMargin();
    window.addEventListener("resize", measureScrollMargin);
    return () => window.removeEventListener("resize", measureScrollMargin);
  }, [measureScrollMargin, loading, products.length]);

  const virtualizer = useWindowVirtualizer({
    count: products.length,
    estimateSize: () => 120,
    overscan: 5,
    scrollMargin,
    // 서버에는 화면 크기가 없어 아무것도 그리지 않는다. 첫 HTML 에 1페이지 제품 링크가 들어가도록 높이를 준다.
    initialRect: { width: 0, height: 120 * initialProducts.length },
    getItemKey: (index) => products[index].id,
  });

  const smallCategories = Array.from(
    new Set(categories.map((c) => c.smallCategory).filter(Boolean)),
  );

  const refetch = useCallback(
    async (nextPeriod: RankingTab, nextCategory: string | undefined) => {
      const currentRequest = ++requestId.current;
      setLoading(true);
      setHasNext(false);
      try {
        const { results, next } = await fetchRanking({ period: nextPeriod, category: nextCategory, page: 1 });
        if (currentRequest !== requestId.current) return;
        setProducts(results);
        setHasNext(next !== null);
        setPage(1);
        setAsOf(new Date().toISOString());
      } finally {
        if (currentRequest === requestId.current) setLoading(false);
      }
    },
    [],
  );

  const loadMore = useCallback(async () => {
    if (loadingMoreRef.current || !hasNext || loading) return;
    loadingMoreRef.current = true;
    const currentRequest = requestId.current;
    setLoadingMore(true);
    try {
      const nextPage = page + 1;
      const response = await fetchRanking({ period, category: activeCategory, page: nextPage });
      if (currentRequest !== requestId.current) return;
      setProducts((previous) => [...previous, ...response.results]);
      setHasNext(response.next !== null);
      setPage(nextPage);
    } finally {
      loadingMoreRef.current = false;
      setLoadingMore(false);
    }
  }, [activeCategory, hasNext, loading, page, period]);

  useEffect(() => {
    if (!hasNext || loading) return;
    const checkScroll = () => {
      const list = listRef.current;
      if (!list) return;
      const remaining = list.getBoundingClientRect().bottom - window.innerHeight;
      if (remaining < 400) void loadMore();
    };
    window.addEventListener("scroll", checkScroll, { passive: true });
    window.addEventListener("resize", checkScroll);
    checkScroll();
    return () => {
      window.removeEventListener("scroll", checkScroll);
      window.removeEventListener("resize", checkScroll);
    };
  }, [hasNext, loading, loadMore, products.length]);

  const updatePeriodUrl = (next: RankingTab) => {
    const url = new URL(window.location.href);
    url.searchParams.set("period", next);
    window.history.replaceState(null, "", `${url.pathname}${url.search}${url.hash}`);
  };

  const handlePeriodChange = (next: RankingTab) => {
    updatePeriodUrl(next);
    setPeriod(next);
    setActiveCategory(undefined);
    refetch(next, undefined);
  };

  const handleCategoryChange = (cat: string | undefined) => {
    setActiveCategory(cat);
    refetch(period, cat);
  };

  const handleReset = () => {
    updatePeriodUrl("daily");
    setPeriod("daily");
    setActiveCategory(undefined);
    refetch("daily", undefined);
  };

  return (
    <div className="flex flex-col">
      {/* period tabs */}
      <div className="flex border-b border-gray100">
        <button
          type="button"
          onClick={() => handlePeriodChange("daily")}
          className={cn(
            "px-4 py-3 text-xs",
            period === "daily" ? "border-b-2 border-gray900 font-bold text-gray900" : "text-gray400",
          )}
        >
          현재 급상승 랭킹
        </button>
        <button
          type="button"
          onClick={() => handlePeriodChange("monthly")}
          className={cn(
            "px-4 py-3 text-xs",
            period === "monthly" ? "border-b-2 border-gray900 font-bold text-gray900" : "text-gray400",
          )}
        >
          월간 랭킹
        </button>
      </div>

      {/* category filter */}
      <div className="flex gap-2 overflow-x-auto px-4 py-3 no-scrollbar">
        {["전체", ...smallCategories].map((cat) => {
          const isActive = cat === "전체" ? activeCategory === undefined : activeCategory === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => handleCategoryChange(cat === "전체" ? undefined : cat)}
              className={cn(
                "shrink-0 rounded-full px-3.5 py-1.5 text-xs",
                isActive
                  ? "bg-green500 text-white"
                  : "border border-gray200 bg-white text-gray700",
              )}
            >
              {cat}
            </button>
          );
        })}
      </div>

      {/* reset and retrieval time */}
      <div className="flex items-center justify-between px-4 pb-1 text-xs text-gray300">
        <button type="button" onClick={handleReset} className="flex items-center gap-1">
          <IconArrowBackUp size={14} stroke={1.75} aria-hidden="true" />
          <span>초기화</span>
        </button>
        <span className="flex items-center gap-1">
          <IconClock size={14} stroke={1.75} aria-hidden="true" />
          <span>{formatAsOf(asOf)} 기준</span>
        </span>
      </div>

      {/* list */}
      {loading ? (
        <div className="delay-appear flex flex-col">
          {Array.from({ length: 10 }).map((_, i) => (
            <Skeleton
              key={i}
              className="h-26 rounded-none border-b border-gray100"
            />
          ))}
        </div>
      ) : (
        <ul
          ref={listRef}
          style={{ height: `${virtualizer.getTotalSize()}px`, position: "relative" }}
        >
          {virtualizer.getVirtualItems().map((item) => (
            <li
              key={item.key}
              data-index={item.index}
              ref={virtualizer.measureElement}
              className="border-b border-gray100"
              style={{
                position: "absolute",
                top: 0,
                left: 0,
                width: "100%",
                transform: `translateY(${item.start - scrollMargin}px)`,
              }}
            >
              <RankingItem product={products[item.index]} rank={item.index + 1} showDiff />
            </li>
          ))}
        </ul>
      )}
      {loadingMore && <div role="status" className="py-4 text-center text-xs text-gray400">랭킹을 불러오는 중...</div>}
    </div>
  );
}
