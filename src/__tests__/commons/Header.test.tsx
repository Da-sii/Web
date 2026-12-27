import { render, screen } from "@testing-library/react";
import { expect, test, vi } from "vitest";
import { Header } from "@/components/commons/Header";

vi.mock("@/components/commons/Icon/Icon", () => ({ default: () => <span /> }));

let pathname = "/";
vi.mock("next/navigation", () => ({
  usePathname: () => pathname,
  useRouter: () => ({ push: vi.fn(), back: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));

// 앱 웹뷰의 AppBridge 는 a[href] 클릭만 네이티브 홈 탭으로 넘긴다
test.each(["/ingredients/guides", "/ingredients/guides/1", "/products/1"])(
  "%s 의 홈 버튼은 링크다",
  (path) => {
    pathname = path;
    render(<Header />);
    expect(screen.getByRole("link", { name: "홈으로 이동" })).toHaveAttribute("href", "/");
  },
);
