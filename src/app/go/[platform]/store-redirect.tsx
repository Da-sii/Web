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
    const timer = window.setTimeout(() => window.location.replace(storeUrl), 300);
    return () => window.clearTimeout(timer);
  }, [platform, storeUrl]);

  return (
    <div className="fixed inset-0 z-[9999] flex flex-col items-center justify-center gap-8 bg-white" role="status" aria-label="앱 스토어로 이동 중">
      <Image src="/images/logo.png" alt="dasii" width={187} height={55} priority className="h-auto w-[187px]" />
      <span className="size-8 animate-spin rounded-full border-[3px] border-green600 border-t-transparent" aria-hidden="true" />
    </div>
  );
}
