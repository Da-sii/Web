"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ANDROID_STORE_URL, IOS_STORE_URL } from "@/lib/app-store";

const steps = [["기본 정보 입력", "건강 목표, 나이대, 성별"], ["생활 습관 확인", "운동, 카페인, 수면, 식사 등"], ["맞춤 성분 추천", "내 상황에 최적화된 성분 TOP 3"]];

export function RecommendationPage() {
  const router = useRouter();
  const [showApp, setShowApp] = useState(false);
  const [privacy, setPrivacy] = useState(false);
  return <section className="min-h-[520px] bg-white text-gray900">
    <header className="border-b border-gray100 px-5 py-4 text-center font-extrabold">맞춤 분석</header>
    <div className="px-5 pt-8 pb-12">
      <h1 className="text-center text-2xl leading-9 font-extrabold">나에게 <span className="text-green500">딱 맞는</span><br />보조제를 찾아드려요</h1>
      <p className="mt-5 mb-5 text-center text-sm font-bold text-gray600">9가지 질문으로 내 건강 상태와 생활 습관에<br />최적화된 성분을 추천해드려요</p>
      <ol className="space-y-3">{steps.map(([title, description], index) => <li key={title} className="flex items-center rounded-[14px] bg-white px-4 py-3.5 shadow-[0_7px_15px_rgba(0,0,0,0.06)]"><span className="flex size-8 shrink-0 items-center justify-center rounded-[10px] bg-green50 text-sm font-extrabold text-green500">{index + 1}</span><span className="ml-3.5"><strong className="block text-sm">{title}</strong><small className="text-gray400">{description}</small></span></li>)}</ol>
      <div className="mt-5 flex items-center justify-between gap-2 text-xs font-bold text-gray500"><span>[필수] 맞춤 분석 민감정보 수집 및 이용 동의</span><button className="shrink-0 underline" onClick={() => setPrivacy(true)}>보기</button></div>
      <div className="mt-5 flex gap-2.5"><button onClick={() => router.back()} className="flex-1 rounded-[17px] border border-green500 py-3 font-extrabold text-green500">다음에 하기</button><button onClick={() => setShowApp(true)} className="flex-[1.86] rounded-[17px] bg-green500 py-3 font-extrabold text-white">동의 후 시작하기</button></div>
      {showApp && <div role="dialog" aria-label="앱에서 추천받기" className="mt-6 rounded-2xl border border-green500 bg-green50 p-5"><h2 className="font-extrabold">앱에서 맞춤 추천을 시작해 주세요</h2><p className="mt-2 text-sm">추천 분석은 앱 로그인 후 이용할 수 있어요.</p><div className="mt-4 flex gap-4 text-sm font-bold text-green500"><a href={ANDROID_STORE_URL}>Android 앱</a><a href={IOS_STORE_URL}>iOS 앱</a></div></div>}
      {privacy && <div role="dialog" aria-label="민감정보 수집 및 이용 동의" className="mt-6 rounded-2xl border p-5"><div className="flex justify-between"><strong>민감정보 수집 및 이용 동의</strong><button onClick={() => setPrivacy(false)} aria-label="닫기">×</button></div><Link className="mt-3 block text-sm underline" href="/terms/recommendationPrivacy" target="_blank">약관 전문 보기</Link></div>}
    </div>
  </section>;
}
