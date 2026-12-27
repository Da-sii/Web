"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { classifyLink, isInApp, isNativePath, postToApp } from "@/lib/app-bridge";

/**
 * 앱 웹뷰 안에서만 동작한다. 일반 브라우저에서는 아무것도 하지 않는다.
 *
 * - 링크 클릭을 가로채 네이티브 화면/외부 앱으로 넘긴다
 *   (Next 의 클라이언트 이동은 pushState 라 웹뷰가 감지하지 못한다).
 * - window.open 도 외부 열기로 넘긴다.
 * - history.back(헤더 ← 버튼, router.back)을 앱에 넘긴다. 웹뷰 첫 화면에서는
 *   웹 히스토리가 없어 아무 일도 안 일어나므로, 앱이 네이티브 화면을 닫아야 한다.
 * - 라우트 변경을 앱에 알려 분석 이벤트를 남기게 한다.
 * - router.push 로 네이티브 경로에 들어온 경우 되돌리고 앱에 넘긴다.
 */
export function AppBridge() {
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (!isInApp()) return;

    const root = window.__DASII_APP__?.root;

    function onClick(event: MouseEvent) {
      if (event.defaultPrevented || event.button !== 0) return;
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const anchor = (event.target as Element | null)?.closest?.("a[href]");
      if (!(anchor instanceof HTMLAnchorElement)) return;
      if (anchor.hasAttribute("download")) return;

      const action = classifyLink(
        anchor.href,
        window.location.origin,
        root,
        anchor.target === "_blank",
      );
      if (action.kind === "web") return;

      // 전파는 막지 않는다: 링크의 onClick(팝업 닫기, GA 이벤트 등)은 그대로 실행되고,
      // Next Link 는 defaultPrevented 를 보고 웹 안 이동만 건너뛴다.
      event.preventDefault();
      if (action.kind === "native") postToApp({ type: "navigate", path: action.path });
      else postToApp({ type: "openExternal", url: action.url });
    }

    const originalOpen = window.open;
    window.open = (url?: string | URL, ...rest) => {
      if (url == null) return originalOpen.call(window, url, ...rest);
      const action = classifyLink(String(url), window.location.origin, root, true);
      if (action.kind === "native") postToApp({ type: "navigate", path: action.path });
      else if (action.kind === "external") postToApp({ type: "openExternal", url: action.url });
      else return originalOpen.call(window, url, ...rest);
      return null;
    };

    const originalBack = window.history.back.bind(window.history);
    window.history.back = () => postToApp({ type: "back" });

    window.__dasiiNavigate = (path: string) => router.push(path);

    // capture 단계에서 Next Link 의 onClick 보다 먼저 받는다
    document.addEventListener("click", onClick, true);
    return () => {
      document.removeEventListener("click", onClick, true);
      window.open = originalOpen;
      window.history.back = originalBack;
      delete window.__dasiiNavigate;
    };
  }, [router]);

  useEffect(() => {
    if (!isInApp() || !pathname) return;

    if (isNativePath(pathname)) {
      // 링크가 아니라 router.push 로 들어온 경우. 웹 화면은 되돌리고 앱에 넘긴다.
      postToApp({ type: "navigate", path: `${pathname}${window.location.search}` });
      // history.back 은 앱으로 넘어가므로 웹 히스토리만 되돌리려면 go(-1) 을 쓴다
      window.history.go(-1);
      return;
    }
    postToApp({ type: "route", path: pathname });
  }, [pathname, router]);

  return null;
}
