"use client";

import { useEffect, useState, useTransition, useRef, useCallback, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ArrowUp, X, Check, ChevronDown, Grid2X2, List } from "lucide-react";
import type { Product, SearchProduct, SearchSortOption } from "@/types/models";
import Icon from "@/components/commons/Icon/Icon";
import { useNavProgress } from "@/components/commons/NavProgress";
import { ProductListRow } from "@/components/commons/ProductListRow";
import { ProductCard } from "@/components/commons/ProductCard";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { trackEvent } from '@/lib/analytics';

const RECENT_KEY = "dasii.recent-searches";
const RECENT_MAX = 10;

interface SearchPageProps {
  initialWord?: string;
  results?: SearchProduct[] | null;
  totalCount?: number;
  initialSort?: SearchSortOption;
  recommendedKeywords?: string[];
}

export function SearchPage({ initialWord = "", results = null, totalCount = 0, initialSort = "monthly_rank", recommendedKeywords = [] }: SearchPageProps) {
  const router = useRouter();
  const setNavPending = useNavProgress();
  const [, startTransition] = useTransition();
  const [word, setWord] = useState(initialWord);
  const [recent, setRecent] = useState<string[]>([]);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(RECENT_KEY);
      if (raw) {
        const parsed: unknown = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          setRecent(parsed.filter((v): v is string => typeof v === "string"));
        }
      }
    } catch {
      // ignore corrupt localStorage
    }
  }, []);

  useEffect(() => {
    const trimmed = initialWord.trim();
    if (!trimmed) return;
    setRecent((prev) => {
      const next = [trimmed, ...prev.filter((w) => w !== trimmed)].slice(0, RECENT_MAX);
      try {
        window.localStorage.setItem(RECENT_KEY, JSON.stringify(next));
      } catch {
        // ignore quota errors
      }
      return next;
    });
  }, [initialWord]);

  const navigateToSearch = (text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;

    trackEvent('search', {
    search_term: trimmed,
  });
    // 링크 밖 이동이라 useLinkStatus가 잡지 못한다 — 상단 바에 직접 알린다.
    setNavPending(true);
    startTransition(() => {
      router.push(`/search?word=${encodeURIComponent(trimmed)}`);
    });
  };

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    navigateToSearch(word);
  };

  const handleTagClick = (text: string) => {
    setWord(text);
    navigateToSearch(text);
  };

  const removeRecent = (text: string) => {
    setRecent((prev) => {
      const next = prev.filter((w) => w !== text);
      try {
        window.localStorage.setItem(RECENT_KEY, JSON.stringify(next));
      } catch {
        // ignore quota errors
      }
      return next;
    });
  };

  const clearAll = () => {
    setRecent([]);
    try {
      window.localStorage.removeItem(RECENT_KEY);
    } catch {
      // ignore quota errors
    }
  };

  const showResults = initialWord.trim() !== "" && results !== null;

  return (
    <div className="flex w-full flex-col">
      <form onSubmit={handleSubmit} className="px-4 pt-3 pb-2">
        <div className="relative">
          <input
            type="text"
            value={word}
            onChange={(e) => setWord(e.target.value)}
            placeholder="성분, 제품명으로 검색해보세요"
            aria-label="검색어"
            autoFocus
            enterKeyHint="search"
            className="h-11 w-full rounded-full border-0 bg-gray50 pr-20 pl-4 text-sm outline-none placeholder:text-gray300 focus-visible:ring-2 focus-visible:ring-ring/30"
          />
          {word && (
            <button
              type="button"
              onClick={() => setWord("")}
              aria-label="검색어 지우기"
              className="absolute top-1/2 right-11 -translate-y-1/2 flex size-5 items-center justify-center rounded-full bg-gray300"
            >
              <X className="size-3 text-gray100" />
            </button>
          )}
          <Button
            type="submit"
            variant="ghost"
            size="icon-lg"
            aria-label="검색"
            className="absolute top-1/2 right-1 -translate-y-1/2 text-gray600"
          >
            <Icon icon="IC_Search" size="lg" />
          </Button>
        </div>
      </form>

      {showResults ? (
        results.length > 0 ? (
          <SearchResults key={`${initialWord}:${initialSort}`} products={results} totalCount={totalCount} sort={initialSort} word={initialWord} />
        ) : (
          <section className="flex flex-col items-center px-4 pt-10 text-center">
            <p className="text-sm leading-5 text-gray400">
              &apos;{initialWord}&apos;에 대한<br />검색 결과가 없습니다.
            </p>
            {recommendedKeywords.length > 0 && <p className="mt-6 text-xs text-gray400">이런 검색어는 어떠세요?</p>}
            <ul className="mt-3 flex max-w-xs flex-wrap justify-center gap-2">
              {recommendedKeywords.map((keyword) => (
                <li key={keyword}>
                  <button
                    type="button"
                    onClick={() => handleTagClick(keyword)}
                    className="rounded-full border border-gray200 px-3.5 py-2 text-xs text-gray500"
                  >
                    {keyword}
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )
      ) : (
        <RecentSearches
          recent={recent}
          onTagClick={handleTagClick}
          onRemove={removeRecent}
          onClearAll={clearAll}
        />
      )}
    </div>
  );
}

interface RecentSearchesProps {
  recent: string[];
  onTagClick: (text: string) => void;
  onRemove: (text: string) => void;
  onClearAll: () => void;
}

function RecentSearches({ recent, onTagClick, onRemove, onClearAll }: RecentSearchesProps) {
  return (
    <section className="flex flex-col gap-3 px-4 py-3">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-bold">최근 검색</h2>
        {recent.length > 0 && (
          <Button
            type="button"
            variant="ghost"
            size="xs"
            onClick={onClearAll}
            className="px-0 text-xs text-gray500 hover:text-foreground"
          >
            전체삭제
          </Button>
        )}
      </div>
      {recent.length === 0 ? (
        <p className="py-4 text-center text-sm text-muted-foreground">
          최근 검색 내역이 없습니다.
        </p>
      ) : (
        <ul className="-mx-4 flex gap-2 overflow-x-auto px-4 no-scrollbar">
          {recent.map((text) => (
            <li key={text} className="shrink-0">
              <div className="inline-flex items-center gap-1.5 rounded-full py-1.5 pr-1 pl-3 text-sm">
                <Button
                  type="button"
                  variant="ghost"
                  size="xs"
                  onClick={() => onTagClick(text)}
                  className="line-clamp-1 h-auto max-w-[160px] justify-start px-0 text-sm font-normal"
                >
                  {text}
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-xs"
                  onClick={() => onRemove(text)}
                  aria-label={`${text} 삭제`}
                  className="size-5 text-muted-foreground hover:text-foreground"
                >
                  <X className="size-4" />
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function SearchResults({ products, totalCount, sort, word }: {
  products: SearchProduct[];
  totalCount: number;
  sort: SearchSortOption;
  word: string;
}) {
  const router = useRouter();
  const [viewMode, setViewMode] = useState<"grid" | "list">("list");
  const [showTop, setShowTop] = useState(false);
  const [items, setItems] = useState(products);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [sortOpen, setSortOpen] = useState(false);
  const sentinel = useRef<HTMLDivElement>(null);
  const loadingRef = useRef(false);
  const sortOptions: { value: SearchSortOption; label: string }[] = [
    { value: "monthly_rank", label: "랭킹순" },
    { value: "review_desc", label: "리뷰순" },
    // { value: "rating_desc", label: "별점순" },
    // { value: "created_desc", label: "최신순" },
  ];
  const loadMore = useCallback(async () => {
    if (loadingRef.current || items.length >= totalCount) return;
    loadingRef.current = true;
    setLoading(true);
    try {
      const nextPage = page + 1;
      const query = new URLSearchParams({ word, sort, page: String(nextPage) });
      const response = await fetch(`/api/search?${query}`);
      if (!response.ok) throw new Error("검색 결과를 불러오지 못했습니다.");
      const data: { results: SearchProduct[] } = await response.json();
      setItems((current) => [...current, ...data.results.filter((item) => !current.some((existing) => existing.id === item.id))]);
      setPage(nextPage);
    } finally {
      loadingRef.current = false;
      setLoading(false);
    }
  }, [items, page, sort, totalCount, word]);

  useEffect(() => {
    const target = sentinel.current;
    if (!target || items.length >= totalCount) return;
    const observer = new IntersectionObserver(([entry]) => { if (entry.isIntersecting) void loadMore(); }, { rootMargin: "400px" });
    observer.observe(target);
    return () => observer.disconnect();
  }, [items.length, totalCount, loadMore]);

  useEffect(() => {
    const update = () => setShowTop(window.scrollY > 300);
    window.addEventListener("scroll", update, { passive: true });
    update();
    return () => window.removeEventListener("scroll", update);
  }, []);

  const changeSort = (next: SearchSortOption) => {
    const params = new URLSearchParams({ word });
    if (next !== "monthly_rank") params.set("sort", next);
    router.push(`/search?${params.toString()}`);
  };

  return (
    <section className="flex flex-col">
      <div className="flex items-center justify-between px-4 py-2">
        <span className="text-xs font-semibold">총 {totalCount}개</span>
        <div className="flex items-center gap-3">
          <Popover open={sortOpen} onOpenChange={setSortOpen}>
            <PopoverTrigger asChild>
              <button type="button" className="flex items-center gap-1 text-xs font-bold">
                {sortOptions.find((option) => option.value === sort)?.label}<ChevronDown className="size-3" />
              </button>
            </PopoverTrigger>
            <PopoverContent align="end" className="w-32 p-1">
              {sortOptions.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => { setSortOpen(false); changeSort(option.value); }}
                  className="flex w-full items-center justify-between rounded px-3 py-2 text-sm hover:bg-gray50"
                >
                  <span>{option.label}</span>
                  {sort === option.value && <Check className="size-3.5 text-gray900" />}
                </button>
              ))}
            </PopoverContent>
          </Popover>
          <button type="button" aria-label={viewMode === "list" ? "그리드 뷰로 전환" : "리스트 뷰로 전환"} onClick={() => setViewMode(viewMode === "list" ? "grid" : "list")}>{viewMode === "list" ? <Grid2X2 className="size-4" /> : <List className="size-4" />}</button>
        </div>
      </div>
      {viewMode === "list" ? (
        <ul className="flex flex-col divide-y divide-gray100">
          {items.map((product) => (
            <li key={product.id}><ProductListRow product={product as Product} /></li>
          ))}
        </ul>
      ) : (
        <ul className="grid grid-cols-2 gap-3 px-4 py-2">
          {items.map((product) => (
            <li key={product.id}><ProductCard product={product as Product} /></li>
          ))}
        </ul>
      )}
      <div ref={sentinel} aria-hidden="true" />
      {loading && <p className="py-4 text-center text-sm text-gray500">불러오는 중...</p>}
      {showTop && (
        <button
          type="button"
          aria-label="맨 위로"
          onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
          className="fixed right-4 bottom-20 z-20 flex size-11 items-center justify-center rounded-full border border-gray200 bg-white text-gray900 shadow-md md:right-[calc(50vw-15rem)]"
        >
          <ArrowUp className="size-5" />
        </button>
      )}
    </section>
  );
}
