import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, test, vi } from "vitest";
import { SearchPage } from "@/components/pages/Search/SearchPage";

vi.mock("@/components/commons/Icon/Icon", () => ({ default: () => <span /> }));

const push = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push }),
  usePathname: () => "/search",
}));

const keywords = ["체지방 관리", "혈당 조절", "장 건강 개선", "기타가공품"];


describe("SearchPage empty results", () => {
  test("검색어와 추천 키워드를 순서대로 보여주고 툴바를 숨긴다", () => {
    render(<SearchPage initialWord="ㅁㄴㅇㄹ" results={[]} totalCount={0} recommendedKeywords={keywords} />);
    expect(screen.getByText(/ㅁㄴㅇㄹ.*대한/)).toBeInTheDocument();
    expect(screen.getByText(/검색 결과가 없습니다/)).toBeInTheDocument();
    expect(screen.queryByText("총 0개")).not.toBeInTheDocument();
    expect(screen.queryByText("최근 검색")).not.toBeInTheDocument();
    expect(screen.getByText("이런 검색어는 어떠세요?")).toBeInTheDocument();
    const chips = screen.getAllByRole("button").filter((button) => keywords.includes(button.textContent ?? ""));
    expect(chips.map((button) => button.textContent)).toEqual(keywords);
  });

  test("추천 키워드를 누르면 해당 검색어로 이동한다", () => {
    push.mockClear();
    render(<SearchPage initialWord="ㅁㄴㅇㄹ" results={[]} totalCount={0} recommendedKeywords={keywords} />);
    fireEvent.click(screen.getByRole("button", { name: "혈당 조절" }));
    expect(push).toHaveBeenCalledWith(`/search?word=${encodeURIComponent("혈당 조절")}`);
  });
});

describe("SearchPage sorting", () => {
  test("정렬을 팝오버로 열고 랭킹순·리뷰순만 표시한다", () => {
    render(<SearchPage initialWord="제품" results={[{
      id: 1, name: "제품", image: "", company: "브랜드", reviewCount: 0, reviewAvg: null,
    }]} totalCount={1} />);
    fireEvent.click(screen.getByRole("button", { name: "랭킹순" }));
    expect(screen.getByRole("button", { name: "리뷰순" })).toBeInTheDocument();
    expect(screen.queryByText("별점순")).not.toBeInTheDocument();
    expect(screen.queryByText("최신순")).not.toBeInTheDocument();
    expect(screen.queryByText("정렬")).not.toBeInTheDocument();
  });
});
