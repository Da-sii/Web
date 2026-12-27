/**
 * 앱 웹뷰 안에서 로그인한 사용자로 API를 부르는 클라이언트 전용 모듈.
 *
 * - 토큰은 앱이 갖고 있고, 웹은 필요할 때 브리지로 받아 이 모듈 메모리에만 둔다
 *   (localStorage·쿠키·URL·전역 변수에 남기지 않는다).
 * - 401이면 앱에 갱신을 한 번 요청하고 다시 시도한다.
 * - 일반 브라우저나 구버전 앱에서는 토큰 없이(비로그인) 호출한다.
 *
 * 서버 컴포넌트의 캐시되는 fetch(api.ts)와 섞지 않는다. 사용자별 응답이 캐시에 남지 않게
 * 여기서는 항상 no-store 로 부른다.
 */
import {
  hasAppCapability,
  postToApp,
  type AppAuthReply,
} from "@/lib/app-bridge";

const REPLY_TIMEOUT_MS = 3000;

let cachedToken: string | null = null;
let sequence = 0;
const pending = new Map<string, (token: string | null) => void>();

function installReplyHandler() {
  if (window.__dasiiAppReply) return;
  window.__dasiiAppReply = (reply: AppAuthReply) => {
    const resolve = pending.get(reply?.id);
    if (!resolve) return;
    pending.delete(reply.id);
    resolve(typeof reply.token === "string" && reply.token ? reply.token : null);
  };
}

/**
 * 앱에 토큰을 요청한다. 비로그인·미지원 앱·시간 초과면 null.
 * @param rejected 직전 토큰이 401로 거절됐으면 true(앱이 갱신해서 준다)
 */
export function requestAppToken(rejected = false): Promise<string | null> {
  if (!hasAppCapability("auth")) return Promise.resolve(null);
  if (!rejected && cachedToken) return Promise.resolve(cachedToken);

  installReplyHandler();
  sequence += 1;
  const id = `auth-${Date.now()}-${sequence}`;

  return new Promise((resolve) => {
    const timer = setTimeout(() => {
      pending.delete(id);
      resolve(null);
    }, REPLY_TIMEOUT_MS);

    pending.set(id, (token) => {
      clearTimeout(timer);
      cachedToken = token;
      resolve(token);
    });
    postToApp({ type: "auth", id, rejected });
  });
}

/** 메모리에 둔 토큰을 버린다(테스트·로그아웃용) */
export function clearAppToken() {
  cachedToken = null;
}

/** 앱의 로그인 화면을 연다. 앱 밖이거나 미지원 앱이면 false. */
export function openAppLogin(): boolean {
  if (!hasAppCapability("login")) return false;
  postToApp({ type: "login" });
  return true;
}

function apiUrl(path: string): string {
  const base = process.env.NEXT_PUBLIC_API_URL;
  if (!base) throw new Error("NEXT_PUBLIC_API_URL is not defined");
  return new URL(path, base).toString();
}

function withAuth(init: RequestInit, token: string | null): RequestInit {
  const headers = new Headers(init.headers);
  if (token) headers.set("Authorization", `Bearer ${token}`);
  return { ...init, headers, cache: "no-store", credentials: "omit" };
}

/**
 * API 경로를 앱 로그인 사용자로 부른다. 토큰이 없으면 비로그인으로 부른다.
 * 401이면 토큰을 갱신해 한 번만 다시 시도한다.
 */
export async function authedFetch(
  path: string,
  init: RequestInit = {},
): Promise<Response> {
  const url = apiUrl(path);
  const token = await requestAppToken();
  const res = await fetch(url, withAuth(init, token));
  if (res.status !== 401 || !token) return res;

  const renewed = await requestAppToken(true);
  if (!renewed) return res;
  return fetch(url, withAuth(init, renewed));
}
