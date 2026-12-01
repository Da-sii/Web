import { notFound } from "next/navigation";
import { ANDROID_STORE_URL, IOS_STORE_URL } from "@/lib/app-store";
import { StoreRedirect } from "./store-redirect";

export default async function StoreRedirectPage({
  params,
}: {
  params: Promise<{ platform: string }>;
}) {
  const { platform } = await params;
  if (platform !== "ios" && platform !== "android") notFound();

  return (
    <StoreRedirect
      platform={platform}
      storeUrl={platform === "ios" ? IOS_STORE_URL : ANDROID_STORE_URL}
    />
  );
}
