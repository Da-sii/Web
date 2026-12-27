import { afterEach, describe, expect, test, vi } from "vitest";
import { classifyLink, isInApp, isNativePath, postToApp } from "@/lib/app-bridge";

const ORIGIN = "https://web.dasii.kr";

describe("classifyLink", () => {
  test("상품 상세·추천·마이페이지는 네이티브로 넘긴다", () => {
    expect(classifyLink("/products/12", ORIGIN, "/")).toEqual({ kind: "native", path: "/products/12" });
    expect(classifyLink("/recommendation", ORIGIN, "/")).toEqual({ kind: "native", path: "/recommendation" });
    expect(classifyLink("/mypage", ORIGIN, "/")).toEqual({ kind: "native", path: "/mypage" });
  });

  test("쿼리를 유지한다", () => {
    expect(classifyLink("/products/3?tab=review", ORIGIN, "/")).toEqual({
      kind: "native",
      path: "/products/3?tab=review",
    });
  });

  test("다른 탭 루트는 네이티브 탭 전환, 현재 루트는 웹 안에서 이동", () => {
    expect(classifyLink("/category", ORIGIN, "/")).toEqual({ kind: "native", path: "/category" });
    expect(classifyLink("/category", ORIGIN, "/category")).toEqual({ kind: "web" });
    expect(classifyLink("/", ORIGIN, "/category")).toEqual({ kind: "native", path: "/" });
    expect(classifyLink("/", ORIGIN, "/")).toEqual({ kind: "web" });
  });

  test("일반 웹 경로는 웹뷰 안에서 연다", () => {
    expect(classifyLink("/search?word=a", ORIGIN, "/")).toEqual({ kind: "web" });
    expect(classifyLink("/category/list?main=x", ORIGIN, "/category")).toEqual({ kind: "web" });
    expect(classifyLink("/ingredients/guides/3", ORIGIN, "/")).toEqual({ kind: "web" });
  });

  test("외부 도메인·mailto·새 탭은 밖으로 연다", () => {
    expect(classifyLink("https://www.coupang.com/x", ORIGIN, "/")).toEqual({
      kind: "external",
      url: "https://www.coupang.com/x",
    });
    expect(classifyLink("mailto:a@b.com", ORIGIN, "/").kind).toBe("external");
    expect(classifyLink("/terms/privacy", ORIGIN, "/", true).kind).toBe("external");
  });
});

describe("isNativePath", () => {
  test("끝 슬래시를 무시한다", () => {
    expect(isNativePath("/products/1/")).toBe(true);
    expect(isNativePath("/products")).toBe(false);
  });
});

describe("postToApp", () => {
  afterEach(() => {
    delete window.ReactNativeWebView;
    delete window.__DASII_APP__;
  });

  test("일반 브라우저에서는 아무것도 하지 않는다", () => {
    expect(isInApp()).toBe(false);
    expect(() => postToApp({ type: "route", path: "/" })).not.toThrow();
  });

  test("앱 안에서는 source 를 붙여 보낸다", () => {
    const postMessage = vi.fn();
    window.ReactNativeWebView = { postMessage };
    window.__DASII_APP__ = { root: "/" };
    postToApp({ type: "navigate", path: "/products/1" });
    expect(JSON.parse(postMessage.mock.calls[0][0])).toEqual({
      source: "dasii-web",
      type: "navigate",
      path: "/products/1",
    });
  });
});
