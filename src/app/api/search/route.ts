import { NextRequest, NextResponse } from "next/server";
import { searchProducts } from "@/lib/api";
import type { SearchSortOption } from "@/types/models";

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const word = searchParams.get("word")?.trim();
  if (!word) return NextResponse.json({ error: "word is required" }, { status: 400 });
  const rawSort = searchParams.get("sort");
  const sort: SearchSortOption = rawSort === "review_desc" || rawSort === "rating_desc" || rawSort === "created_desc" ? rawSort : "monthly_rank";
  const rawPage = Number(searchParams.get("page"));
  const page = Number.isInteger(rawPage) && rawPage > 0 ? rawPage : 1;
  const data = await searchProducts({ word, sort, page });
  return NextResponse.json(data);
}
