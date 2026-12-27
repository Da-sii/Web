/**
 * 다시 앱(React Native WebView) 안에서 이 웹을 띄울 때 쓰는 브리지.
 *
 * 앱은 페이지가 그려지기 전에 `<html data-dasii-app>` 속성과
 * `window.__DASII_APP__` 를 주입한다. 일반 브라우저에서는 둘 다 없으므로
 * 이 파일의 동작은 전부 no-op 이다.
 *
 * 메시지 형식은 앱 저장소의 lib/webBridge.ts 와 맞춰야 한다.
 */

export const APP_ATTRIBUTE = "data-dasii-app";

/** 웹 → 앱 메시지 */
export type AppBridgeMessage =
  | { source: "dasii-web"; type: "navigate"; path: string }
  | { source: "dasii-web"; type: "openExternal"; url: string }
  | { source: "dasii-web"; type: "route"; path: string }
  /** 웹의 뒤로가기. 앱이 웹 히스토리가 있으면 웹에서, 없으면 네이티브 화면을 닫는다. */
  | { source: "dasii-web"; type: "back" }
  /** 로그인 토큰 요청. 앱은 window.__dasiiAppReply({id, token}) 로 답한다. */
  | { source: "dasii-web"; type: "auth"; id: string; rejected?: boolean }
  /** 네이티브 로그인 화면 열기 */
  | { source: "dasii-web"; type: "login" };

export interface AppContext {
  /** 이 웹뷰가 처음 띄운 경로. 탭 웹뷰라면 "/" 나 "/category". */
  root?: string;
  /** 앱 빌드가 지원하는 브리지 기능. 구버전 앱에는 없을 수 있다. */
  capabilities?: string[];
}

/** 앱이 토큰 요청에 답할 때 넘기는 값 */
export interface AppAuthReply {
  id: string;
  token: string | null;
}

declare global {
  interface Window {
    ReactNativeWebView?: { postMessage: (message: string) => void };
    __DASII_APP__?: AppContext;
    /** 앱이 injectJavaScript 로 웹 내부 이동을 시킬 때 쓴다. */
    __dasiiNavigate?: (path: string) => void;
    /** 앱이 토큰 요청(auth)에 답할 때 부른다. */
    __dasiiAppReply?: (reply: AppAuthReply) => void;
  }
}

export function isInApp(): boolean {
  return (
    typeof window !== "undefined" &&
    !!window.ReactNativeWebView &&
    !!window.__DASII_APP__
  );
}

/** 앱 빌드가 해당 브리지 기능을 지원하는지 */
export function hasAppCapability(name: string): boolean {
  return isInApp() && !!window.__DASII_APP__?.capabilities?.includes(name);
}

type WithoutSource<T> = T extends unknown ? Omit<T, "source"> : never;

export function postToApp(message: WithoutSource<AppBridgeMessage>): void {
  if (!isInApp()) return;
  window.ReactNativeWebView!.postMessage(
    JSON.stringify({ source: "dasii-web", ...message }),
  );
}

/**
 * 앱이 네이티브 화면으로 처리하는 경로.
 * 웹에 페이지가 있더라도 앱 안에서는 네이티브 화면이 기능이 더 많다
 * (로그인 필요한 리뷰 전체 보기·작성, 추천 결과 저장, 계정 관리).
 */
const NATIVE_PATTERNS: RegExp[] = [
  /^\/products\/[^/]+\/?$/,
  /^\/recommendation(?:\/.*)?$/,
  /^\/mypage(?:\/.*)?$/,
];

/** 앱 하단 탭과 겹치는 웹 경로. 현재 웹뷰의 루트가 아닐 때만 탭 전환으로 넘긴다. */
const TAB_ROOTS = ["/", "/category"];

function normalize(pathname: string): string {
  return pathname.length > 1 ? pathname.replace(/\/+$/, "") : pathname;
}

export function isNativePath(pathname: string): boolean {
  return NATIVE_PATTERNS.some((re) => re.test(normalize(pathname)));
}

export type LinkAction =
  | { kind: "native"; path: string }
  | { kind: "external"; url: string }
  | { kind: "web" };

/**
 * 웹뷰 안에서 링크를 눌렀을 때 어디서 열지 정한다.
 * @param href  링크의 절대 URL
 * @param origin 현재 페이지의 origin
 * @param root   현재 웹뷰의 루트 경로
 * @param newTab target="_blank" 여부
 */
export function classifyLink(
  href: string,
  origin: string,
  root: string | undefined,
  newTab = false,
): LinkAction {
  let url: URL;
  try {
    url = new URL(href, origin);
  } catch {
    return { kind: "web" };
  }

  if (url.protocol !== "http:" && url.protocol !== "https:") {
    // mailto:, tel:, intent: 등은 OS에 맡긴다
    return { kind: "external", url: url.href };
  }
  if (url.origin !== origin) return { kind: "external", url: url.href };

  const pathname = normalize(url.pathname);
  const path = `${pathname}${url.search}`;

  if (isNativePath(pathname)) return { kind: "native", path };
  if (TAB_ROOTS.includes(pathname) && pathname !== normalize(root ?? "")) {
    return { kind: "native", path };
  }
  // 같은 사이트라도 새 탭으로 열라는 링크는 웹뷰 안에 새 창을 띄울 수 없으므로 밖으로
  if (newTab) return { kind: "external", url: url.href };
  return { kind: "web" };
}
