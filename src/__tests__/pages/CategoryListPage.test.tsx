import { render, screen, fireEvent, act, waitFor } from "@testing-library/react";
import { describe, expect, test, vi, beforeEach } from "vitest";
import { fetchProducts } from "@/lib/api";
import { TabSwitcher } from "@/components/pages/Category/components/TabSwitcher";
import { SubcategoryFilter } from "@/components/pages/Category/components/SubcategoryFilter";
import { ProductsToolbar } from "@/components/pages/Category/components/ProductsToolbar";
import { CategoryListPage } from "@/components/pages/Category/CategoryListPage";
import type { Category, Product } from "@/types/models";

vi.mock("@/lib/api", () => ({
  fetchProducts: vi.fn().mockResolvedValue({
    count: 2,
    next: null,
    previous: null,
    results: [],
  }),
  fetchCategories: vi.fn().mockResolvedValue([]),
}));

const mockProducts: Product[] = [
  { id: 1, name: "제품1", company: "브랜드1", image: "", reviewCount: 10, reviewAvg: 4.0 },
  { id: 2, name: "제품2", company: "브랜드2", image: "", reviewCount: 5, reviewAvg: 3.5 },
];

const mockCategories: Category[] = [
  {
    category: "다이어트",
    middleCategories: [
      { category: "체지방 감소", smallCategories: ["가르시니아", "공액리놀레산"] },
      { category: "탄수화물 컷", smallCategories: ["흰강낭콩"] },
    ],
  },
  {
    category: "에너지",
    middleCategories: [{ category: "카페인", smallCategories: ["카페인무수물"] }],
  },
];

// ── TabSwitcher ────────────────────────────────────────────────────────────────

describe("TabSwitcher", () => {
  const tabs = ["전체", "체지방 감소", "탄수화물 컷"];

  test("모든 탭을 렌더한다", () => {
    render(<TabSwitcher tabs={tabs} activeTab="전체" onTabChange={vi.fn()} />);
    tabs.forEach((t) => expect(screen.getByText(t)).toBeInTheDocument());
  });

  test("활성 탭에 font-bold 클래스가 있다", () => {
    render(<TabSwitcher tabs={tabs} activeTab="체지방 감소" onTabChange={vi.fn()} />);
    expect(screen.getByText("체지방 감소")).toHaveClass("font-bold");
  });

  test("탭 클릭 시 onTabChange를 호출한다", () => {
    const onTabChange = vi.fn();
    render(<TabSwitcher tabs={tabs} activeTab="전체" onTabChange={onTabChange} />);
    fireEvent.click(screen.getByText("탄수화물 컷"));
    expect(onTabChange).toHaveBeenCalledWith("탄수화물 컷");
  });
});

// ── SubcategoryFilter ─────────────────────────────────────────────────────────

describe("SubcategoryFilter", () => {
  const options = ["가르시니아", "공액리놀레산", "흰강낭콩"];

  test("모든 pills를 렌더한다", () => {
    render(<SubcategoryFilter options={options} activeOption="" onSelect={vi.fn()} />);
    options.forEach((o) => expect(screen.getByText(o)).toBeInTheDocument());
  });

  test("활성 pill에 bg-green500 클래스가 있다", () => {
    render(<SubcategoryFilter options={options} activeOption="가르시니아" onSelect={vi.fn()} />);
    expect(screen.getByText("가르시니아")).toHaveClass("bg-green500");
  });

  test("pill 클릭 시 onSelect를 호출한다", () => {
    const onSelect = vi.fn();
    render(<SubcategoryFilter options={options} activeOption="" onSelect={onSelect} />);
    fireEvent.click(screen.getByText("흰강낭콩"));
    expect(onSelect).toHaveBeenCalledWith("흰강낭콩");
  });
});

// ── ProductsToolbar ───────────────────────────────────────────────────────────

describe("ProductsToolbar", () => {
  test("총 개수를 표시한다", () => {
    render(
      <ProductsToolbar
        totalCount={42}
        sort="monthly_rank"
        onSortChange={vi.fn()}
        viewMode="grid"
        onViewModeChange={vi.fn()}
      />,
    );
    expect(screen.getByText("총 42개")).toBeInTheDocument();
  });

  test("정렬 레이블을 표시한다", () => {
    render(
      <ProductsToolbar
        totalCount={10}
        sort="monthly_rank"
        onSortChange={vi.fn()}
        viewMode="grid"
        onViewModeChange={vi.fn()}
      />,
    );
    expect(screen.getByText("랭킹순")).toBeInTheDocument();
  });

  test("뷰 토글 버튼이 현재 뷰의 반대를 가리킨다", () => {
    const onViewModeChange = vi.fn();
    const { rerender } = render(
      <ProductsToolbar
        totalCount={10}
        sort="monthly_rank"
        onSortChange={vi.fn()}
        viewMode="grid"
        onViewModeChange={onViewModeChange}
      />,
    );
    fireEvent.click(screen.getByLabelText("리스트 뷰로 전환"));
    expect(onViewModeChange).toHaveBeenCalledWith("list");

    rerender(
      <ProductsToolbar
        totalCount={10}
        sort="monthly_rank"
        onSortChange={vi.fn()}
        viewMode="list"
        onViewModeChange={onViewModeChange}
      />,
    );
    expect(screen.getByLabelText("그리드 뷰로 전환")).toBeInTheDocument();
  });
});

// ── CategoryListPage ──────────────────────────────────────────────────────────
// 목록은 @tanstack/react-virtual 로 가상화되어 있다.
// 회귀 방지: 예전에는 존재하지 않는 [data-scroll-root] 를 스크롤 컨테이너로
// 찾고 있어서 가상 아이템이 하나도 만들어지지 않았다(총 개수만 보이고 목록은 빈 화면).
// 아래 두 테스트는 실제 제품이 그려지는지를 검증한다.

describe("CategoryListPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  test("그리드에 제품과 총 개수를 렌더한다", () => {
    render(
      <CategoryListPage
        initialProducts={mockProducts}
        initialCount={2}
        initialHasNext={false}
        categories={mockCategories}
        initialBigCategory="다이어트"
        initialMiddleCategory=""
        initialSmallCategory=""
        initialSort="monthly_rank"
      />,
    );
    expect(screen.getByTestId("product-grid")).toBeInTheDocument();
    expect(screen.getByText("총 2개")).toBeInTheDocument();
    expect(screen.getByText("제품1")).toBeInTheDocument();
    expect(screen.getByText("제품2")).toBeInTheDocument();
  });

  test("리스트 뷰 토글 시 product-list가 렌더된다", () => {
    render(
      <CategoryListPage
        initialProducts={mockProducts}
        initialCount={2}
        initialHasNext={false}
        categories={mockCategories}
        initialBigCategory="다이어트"
        initialMiddleCategory=""
        initialSmallCategory=""
        initialSort="monthly_rank"
      />,
    );
    fireEvent.click(screen.getByLabelText("리스트 뷰로 전환"));
    expect(screen.getByTestId("product-list")).toBeInTheDocument();
    expect(screen.queryByTestId("product-grid")).not.toBeInTheDocument();
    expect(screen.getByText("제품1")).toBeInTheDocument();
    expect(screen.getByText("제품2")).toBeInTheDocument();
  });

  test("추가 페이지가 404면 로딩을 종료하고 재요청하지 않는다", async () => {
    let onIntersect: IntersectionObserverCallback | undefined;
    const previousObserver = globalThis.IntersectionObserver;
    class TestObserver {
      constructor(callback: IntersectionObserverCallback) { onIntersect = callback; }
      observe() {}
      disconnect() {}
      unobserve() {}
      takeRecords() { return []; }
    }
    globalThis.IntersectionObserver = TestObserver as unknown as typeof IntersectionObserver;
    vi.mocked(fetchProducts).mockRejectedValueOnce(new Error("Failed to fetch category products: 404"));
    try {
      render(
        <CategoryListPage
          initialProducts={mockProducts}
          initialCount={12}
          initialHasNext
          categories={mockCategories}
          initialBigCategory="다이어트"
          initialMiddleCategory=""
          initialSmallCategory=""
          initialSort="monthly_rank"
        />,
      );
      await act(async () => {
        onIntersect?.([{ isIntersecting: true } as IntersectionObserverEntry], {} as IntersectionObserver);
      });
      await waitFor(() => expect(fetchProducts).toHaveBeenCalledTimes(1));
      expect(fetchProducts).toHaveBeenCalledWith(expect.objectContaining({ page: 2 }));
      expect(screen.getByText("제품1")).toBeInTheDocument();
    } finally {
      globalThis.IntersectionObserver = previousObserver;
    }
  });

  test("다이소 중분류 탭도 API 카테고리 이름을 사용한다", () => {
    render(
      <CategoryListPage
        initialProducts={mockProducts}
        initialCount={2}
        initialHasNext={false}
        categories={[{ category: "다이소 제품", middleCategories: [
          { category: "새 건강 분류", smallCategories: ["새 소분류"] },
          { category: "새 일반 분류", smallCategories: [] },
        ] }]}
        initialBigCategory="다이소 제품"
        initialMiddleCategory="새 건강 분류"
        initialSmallCategory=""
        initialSort="monthly_rank"
      />,
    );
    expect(screen.getByText("새 건강 분류")).toBeInTheDocument();
    expect(screen.getByText("새 일반 분류")).toBeInTheDocument();
    expect(screen.getByText("새 소분류")).toBeInTheDocument();
  });

  test("중분류 탭들을 렌더한다", () => {
    render(
      <CategoryListPage
        initialProducts={mockProducts}
        initialCount={2}
        initialHasNext={false}
        categories={mockCategories}
        initialBigCategory="다이어트"
        initialMiddleCategory=""
        initialSmallCategory=""
        initialSort="monthly_rank"
      />,
    );
    expect(screen.getByText("체지방 감소")).toBeInTheDocument();
    expect(screen.getByText("탄수화물 컷")).toBeInTheDocument();
  });
});
