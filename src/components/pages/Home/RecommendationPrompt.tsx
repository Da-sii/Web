"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { X } from "lucide-react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { isInApp } from "@/lib/app-bridge";

const key = "homeRecommendationPromptDismissed";

export function RecommendationPrompt() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    // 앱 웹뷰에서는 같은 안내를 네이티브 시트로 띄우므로 웹 팝업은 띄우지 않는다
    if (isInApp()) return;
    const timer = setTimeout(() => setVisible(localStorage.getItem(key) !== "true"), 0);
    return () => clearTimeout(timer);
  }, []);

  return (
    <Dialog open={visible} onOpenChange={setVisible}>
      <DialogContent className="w-[calc(100%-2rem)] max-w-sm overflow-hidden border-0 p-0" showCloseButton={false}>
        <DialogTitle className="sr-only">보조제 추천 안내</DialogTitle>
        <div className="relative min-h-60 bg-[#CFE1FF] px-7 py-8">
          <button type="button" onClick={() => setVisible(false)} aria-label="닫기" className="absolute top-4 right-4 z-10 rounded-full p-1 text-gray900">
            <X size={20} />
          </button>
          <strong className="block pr-6 text-lg font-extrabold">내 몸에 맞는 보조제 추천받기</strong>
          <p className="mt-3 text-sm leading-6">어떤 게 좋을지 몰라 고민인 당신에게,<br /><span className="font-bold text-green500">3분</span> 만에 딱 맞는 보조제를 알려드려요.</p>
          <Link href="/recommendation" onClick={() => setVisible(false)} className="relative z-10 mt-6 inline-block rounded-full bg-white px-4 py-2 text-sm font-bold">추천받으러 가기 →</Link>
          <Image src="/images/recommendation-prompt.png" alt="" width={190} height={150} className="pointer-events-none absolute bottom-0 right-0 h-[150px] w-[190px] object-contain" />
        </div>
        <button type="button" className="py-4 text-sm text-gray500" onClick={() => { localStorage.setItem(key, "true"); setVisible(false); }}>이제 그만 보기</button>
      </DialogContent>
    </Dialog>
  );
}
