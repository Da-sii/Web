import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { authedFetch, clearAppToken, openAppLogin, requestAppToken } from "@/lib/app-auth";

type Sent = { type: string; id?: string; rejected?: boolean };

/** 앱 웹뷰 흉내: postMessage 를 받으면 reply(token 또는 undefined=무응답)로 답한다 */
function installApp(reply: (msg: Sent) => string | null | undefined, capabilities = ["auth", "login"]) {
  const sent: Sent[] = [];
  window.__DASII_APP__ = { root: "/", capabilities };
  window.ReactNativeWebView = {
    postMessage: (raw: string) => {
      const msg = JSON.parse(raw) as Sent;
      sent.push(msg);
      if (msg.type !== "auth") return;
      const token = reply(msg);
      if (token === undefined) return;
      queueMicrotask(() => window.__dasiiAppReply?.({ id: msg.id!, token }));
    },
  };
  return sent;
}

beforeEach(() => {
  vi.stubEnv("NEXT_PUBLIC_API_URL", "https://api.example.com/api/");
  clearAppToken();
});

afterEach(() => {
  delete window.__DASII_APP__;
  delete window.ReactNativeWebView;
  delete window.__dasiiAppReply;
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe("requestAppToken", () => {
  test("앱 밖에서는 요청 없이 null", async () => {
    expect(await requestAppToken()).toBeNull();
  });

  test("auth 를 지원하지 않는 구버전 앱이면 null", async () => {
    const sent = installApp(() => "tok", []);
    expect(await requestAppToken()).toBeNull();
    expect(sent).toHaveLength(0);
  });

  test("id 로 답을 맞춰 받고, 다음 요청은 메모리에서 꺼낸다", async () => {
    const sent = installApp(() => "tok-1");
    expect(await requestAppToken()).toBe("tok-1");
    expect(await requestAppToken()).toBe("tok-1");
    expect(sent).toHaveLength(1);
    expect(sent[0]).toMatchObject({ type: "auth", rejected: false });
  });

  test("비로그인이면 null", async () => {
    installApp(() => null);
    expect(await requestAppToken()).toBeNull();
  });

  test("다른 id 의 답은 무시한다", async () => {
    vi.useFakeTimers();
    installApp(() => undefined);
    const p = requestAppToken();
    window.__dasiiAppReply?.({ id: "other", token: "x" });
    vi.advanceTimersByTime(3000);
    expect(await p).toBeNull();
  });

  test("앱이 답하지 않으면 시간 초과로 null", async () => {
    vi.useFakeTimers();
    installApp(() => undefined);
    const p = requestAppToken();
    vi.advanceTimersByTime(3000);
    expect(await p).toBeNull();
  });
});

describe("authedFetch", () => {
  test("토큰을 헤더에 붙이고 캐시·쿠키를 쓰지 않는다", async () => {
    installApp(() => "tok");
    const fetchMock = vi.fn().mockResolvedValue(new Response("{}", { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);

    await authedFetch("/recommendations/saved/");

    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("https://api.example.com/recommendations/saved/");
    expect(new Headers(init.headers).get("Authorization")).toBe("Bearer tok");
    expect(init.cache).toBe("no-store");
    expect(init.credentials).toBe("omit");
  });

  test("401 이면 갱신을 한 번만 요청해 다시 부른다", async () => {
    const sent = installApp((msg) => (msg.rejected ? "new" : "old"));
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response("", { status: 401 }))
      .mockResolvedValueOnce(new Response("", { status: 401 }));
    vi.stubGlobal("fetch", fetchMock);

    const res = await authedFetch("/x/");

    expect(res.status).toBe(401);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(new Headers(fetchMock.mock.calls[1][1].headers).get("Authorization")).toBe("Bearer new");
    expect(sent.map((m) => m.rejected)).toEqual([false, true]);
  });

  test("비로그인이면 헤더 없이 한 번만 부른다", async () => {
    installApp(() => null);
    const fetchMock = vi.fn().mockResolvedValue(new Response("", { status: 401 }));
    vi.stubGlobal("fetch", fetchMock);

    await authedFetch("/x/");

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(new Headers(fetchMock.mock.calls[0][1].headers).has("Authorization")).toBe(false);
  });
});

describe("openAppLogin", () => {
  test("지원하는 앱이면 login 메시지를 보낸다", () => {
    const sent = installApp(() => null);
    expect(openAppLogin()).toBe(true);
    expect(sent).toEqual([{ source: "dasii-web", type: "login" }]);
  });

  test("앱 밖이면 false", () => {
    expect(openAppLogin()).toBe(false);
  });
});
