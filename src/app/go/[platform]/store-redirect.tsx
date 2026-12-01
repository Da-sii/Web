"use client";

import Image from "next/image";
import { useEffect } from "react";
import { trackEvent } from "@/lib/analytics";

export function StoreRedirect({
  platform,
  storeUrl,
}: {
  platform: "ios" | "android";
  storeUrl: string;
}) {
  useEffect(() => {
    trackEvent("qr_store_redirect", { platform });

    // Give the GTM event a brief chance to leave before navigating away.
    const timer = window.setTimeout(() => window.location.replace(storeUrl), 800);
    return () => window.clearTimeout(timer);
  }, [platform, storeUrl]);

  return (
    <div className="fixed inset-0 z-100 flex flex-col items-center justify-center gap-8 bg-white" role="status" aria-label="앱 스토어로 이동 중">
      <Image src="/images/logo.png" alt="다시" width={187} height={55} priority className="h-auto w-47" />
      <span className="size-8 animate-spin rounded-full border-3 border-green600 border-t-transparent" aria-hidden="true" />
      <a href={storeUrl} className="text-sm text-gray-500 underline">스토어로 이동하지 않으면 여기를 누르세요</a>
    </div>
  );
}
