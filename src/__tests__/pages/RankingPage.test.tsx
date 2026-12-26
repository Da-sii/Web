import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { describe, expect, test, vi, beforeEach } from "vitest";
import { fetchProducts, fetchRanking } from "@/lib/api";
import { RankingItem } from "@/components/pages/Ranking/components/RankingItem";
import { RankingPage } from "@/components/pages/Ranking/RankingPage";
import type { RankingProduct, RankingCategoryItem } from "@/types/models";

vi.mock("@/lib/api", () => ({
  fetchProducts: vi.fn().mockResolvedValue({ count: 0, next: null, previous: null, results: [] }),
  fetchRanking: vi.fn().mockResolvedValue({
    count: 2,
    next: null,
    previous: null,
    results: [],
  }),
}));

const mockProduct: RankingProduct = {
  id: 1,
  name: "랭킹 제품",
  company: "랭킹 브랜드",
  image: "",
  reviewCount: 200,
  reviewAvg: 4.2,
  rankDiff: null,
};

const mockCategories: RankingCategoryItem[] = [
  { bigCategory: "다이어트", middleCategory: "체지방", smallCategory: "가르시니아" },
  { bigCategory: "다이어트", middleCategory: "체지방", smallCategory: "카르니틴" },
];

describe("RankingItem", () => {
  test("rank ≤ 3이면 배지가 green500 클래스를 가진다", () => {
    render(<RankingItem product={mockProduct} rank={1} />);
    const badge = screen.getByTestId("rank-badge");
    expect(badge).toHaveClass("bg-green500");
    expect(screen.getByText("1")).toBeInTheDocument();
  });

  test("rank > 3이면 배지가 gray400 클래스를 가진다", () => {
    render(<RankingItem product={mockProduct} rank={4} />);
    const badge = screen.getByTestId("rank-badge");
    expect(badge).toHaveClass("bg-gray400");
  });

  test("rankDiff === null이면 NEW를 표시한다", () => {
    render(<RankingItem product={{ ...mockProduct, rankDiff: null }} rank={1} />);
    expect(screen.getByText("NEW")).toBeInTheDocument();
  });

  test("rankDiff > 0이면 ▲와 수치를 표시한다", () => {
    render(<RankingItem product={{ ...mockProduct, rankDiff: 3 }} rank={2} />);
    expect(screen.getByText("▲").parentElement).toHaveClass("text-red");
    expect(screen.getByText("3")).toBeInTheDocument();
  });

  test("rankDiff === 0이면 — 를 표시한다", () => {
    render(<RankingItem product={{ ...mockProduct, rankDiff: 0 }} rank={2} />);
    expect(screen.getByText("—")).toBeInTheDocument();
  });

  test("rankDiff < 0이면 ▼와 절대값을 표시한다", () => {
    render(<RankingItem product={{ ...mockProduct, rankDiff: -2 }} rank={3} />);
    expect(screen.getByText("▼").parentElement).toHaveClass("text-blue500");
    expect(screen.getByText("2")).toBeInTheDocument();
  });
});

describe("RankingPage", () => {
  const mockProducts: RankingProduct[] = [
    { id: 1, name: "제품1", company: "브랜드1", image: "", reviewCount: 10, reviewAvg: 4.0, rankDiff: null },
    { id: 2, name: "제품2", company: "브랜드2", image: "", reviewCount: 5, reviewAvg: 3.5, rankDiff: 2 },
  ];

  beforeEach(() => {
    vi.clearAllMocks();
  });

  test("period 탭을 렌더한다", () => {
    render(
      <RankingPage
        initialProducts={mockProducts}
        initialPeriod="daily"
        initialAsOf="2026-12-21T10:30:00.000Z"
        categories={mockCategories}
      />,
    );
    expect(screen.getByText("12.21 19:30 기준")).toBeInTheDocument();
    expect(screen.getByText("현재 급상승 랭킹")).toBeInTheDocument();
    expect(screen.getByText("월간 랭킹")).toBeInTheDocument();
  });

  test("탭 전환과 초기화가 URL period를 갱신한다", () => {
    const replaceState = vi.spyOn(window.history, "replaceState");
    render(
      <RankingPage
        initialProducts={mockProducts}
        initialPeriod="daily"
        initialAsOf="2026-12-21T10:30:00.000Z"
        categories={mockCategories}
      />,
    );
    fireEvent.click(screen.getByText("월간 랭킹"));
    expect(replaceState).toHaveBeenLastCalledWith(null, "", "/?period=monthly");
    fireEvent.click(screen.getByText("초기화"));
    expect(replaceState).toHaveBeenLastCalledWith(null, "", "/?period=daily");
    replaceState.mockRestore();
  });

  test("다이소 탭은 깔끔한 URL로 이동하고 다이소 상품을 보여준다", async () => {
    vi.mocked(fetchProducts).mockResolvedValueOnce({
      count: 1, next: null, previous: null,
      results: [{ id: 10, name: "다이소 상품", company: "다이소", image: "", reviewCount: 0, reviewAvg: null }],
    });
    const replaceState = vi.spyOn(window.history, "replaceState");
    render(
      <RankingPage
        initialProducts={mockProducts}
        initialPeriod="daily"
        initialAsOf="2026-12-21T10:30:00.000Z"
        categories={mockCategories}
      />,
    );
    fireEvent.click(screen.getByText("다이소 랭킹"));
    expect(replaceState).toHaveBeenLastCalledWith(null, "", "/?period=daiso");
    expect(await screen.findByText("다이소 상품")).toBeInTheDocument();
    expect(fetchProducts).toHaveBeenCalledWith({ bigCategory: "다이소 제품", sort: "monthly_rank", page: 1 });
    replaceState.mockRestore();
  });

  test("카테고리 필터 pills를 렌더한다", () => {
    render(
      <RankingPage
        initialProducts={mockProducts}
        initialPeriod="daily"
        initialAsOf="2026-12-21T10:30:00.000Z"
        categories={mockCategories}
      />,
    );
    expect(screen.getByText("전체")).toBeInTheDocument();
    expect(screen.getByText("가르시니아")).toBeInTheDocument();
    expect(screen.getByText("카르니틴")).toBeInTheDocument();
  });

  test("랭킹 아이템들을 렌더한다", () => {
    render(
      <RankingPage
        initialProducts={mockProducts}
        initialPeriod="daily"
        initialAsOf="2026-12-21T10:30:00.000Z"
        categories={mockCategories}
      />,
    );
    expect(screen.getByText("제품1")).toBeInTheDocument();
    expect(screen.getByText("제품2")).toBeInTheDocument();
  });

  test("스크롤 끝에 가까워지면 다음 페이지를 불러온다", async () => {
    vi.mocked(fetchRanking).mockResolvedValueOnce({
      count: 3,
      next: null,
      previous: null,
      results: [{ ...mockProduct, id: 3, name: "제품3" }],
    });
    render(
      <RankingPage
        initialProducts={mockProducts}
        initialPeriod="daily"
        initialAsOf="2026-12-21T10:30:00.000Z"
        initialHasNext
        categories={mockCategories}
      />,
    );
    fireEvent.scroll(window);
    await waitFor(() => expect(fetchRanking).toHaveBeenCalledWith({
      period: "daily", category: undefined, page: 2,
    }));
    expect(await screen.findByText("제품3")).toBeInTheDocument();
  });

  test("daily 탭에서 초기화 버튼을 표시한다", () => {
    render(
      <RankingPage
        initialProducts={mockProducts}
        initialPeriod="daily"
        initialAsOf="2026-12-21T10:30:00.000Z"
        categories={mockCategories}
      />,
    );
    expect(screen.getByText("초기화")).toBeInTheDocument();
  });

  test("monthly 탭에서도 초기화 버튼을 표시한다", () => {
    render(
      <RankingPage
        initialProducts={mockProducts}
        initialPeriod="monthly"
        initialAsOf="2026-12-21T10:30:00.000Z"
        categories={mockCategories}
      />,
    );
    expect(screen.getByText("초기화")).toBeInTheDocument();
  });
});
