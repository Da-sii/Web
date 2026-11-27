"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";

const key = "homeRecommendationPromptDismissed";
export function RecommendationPrompt() {
  const [visible, setVisible] = useState(false);
  useEffect(() => { const timer = setTimeout(() => setVisible(localStorage.getItem(key) !== "true"), 0); return () => clearTimeout(timer); }, []);
  if (!visible) return null;
  return <div className="fixed inset-0 z-40 flex items-end justify-center bg-black/60" role="dialog" aria-label="보조제 추천 안내">
    <div className="w-full max-w-lg overflow-hidden rounded-t-2xl bg-white">
      <div className="relative h-[150px] bg-[#CFE1FF] px-10 pt-7">
        <strong className="text-sm">내 몸에 맞는 보조제 추천받기</strong>
        <p className="mt-2 text-xs">어떤 게 좋을지 몰라 고민인 당신에게,<br /><span className="text-green500">3분</span> 만에 딱 맞는 보조제를 알려드려요!</p>
        <Link href="/recommendation" onClick={() => setVisible(false)} className="mt-5 inline-block rounded-full bg-gray50 px-3 py-1.5 text-xs">추천받으러 가기 →</Link>
        <Image src="/images/recommendation-prompt.png" alt="" width={190} height={150} className="pointer-events-none absolute bottom-0 right-0 h-[150px] w-[190px] object-contain" />
      </div>
      <div className="flex h-[63px] items-center justify-between px-6 text-xs"><button className="text-gray300" onClick={() => { localStorage.setItem(key, "true"); setVisible(false); }}>이제 그만 보기</button><button onClick={() => setVisible(false)}>닫기</button></div>
    </div>
  </div>;
}
