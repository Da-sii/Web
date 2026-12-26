import { cn } from "@/lib/utils";
import { ProductListRow } from "@/components/commons/ProductListRow";
import type { Product, RankingProduct } from "@/types/models";

interface RankingItemProps {
  product: RankingProduct;
  rank: number;
  showDiff?: boolean;
}

function RankBadge({ rank }: { rank: number }) {
  const isTop = rank <= 3;
  return (
    <div
      data-testid="rank-badge"
      className={cn(
        "flex h-6 w-6 items-center justify-center rounded-br-lg text-xs font-bold text-white",
        isTop ? "bg-green500" : "bg-gray400",
      )}
    >
      {rank}
    </div>
  );
}

function DiffIndicator({ rankDiff }: { rankDiff: number | null }) {
  if (rankDiff === null) {
    return <span className="text-xs font-bold text-blue500">NEW</span>;
  }
  if (rankDiff === 0) {
    return <span className="text-xs text-gray400">—</span>;
  }
  if (rankDiff > 0) {
    return <span className="inline-flex items-center gap-1.5 text-xs text-red"><span>▲</span><span>{rankDiff}</span></span>;
  }
  return <span className="inline-flex items-center gap-1.5 text-xs text-blue500"><span>▼</span><span>{Math.abs(rankDiff)}</span></span>;
}

export function RankingItem({ product, rank, showDiff = true }: RankingItemProps) {
  return (
    <div className="relative flex items-center">
      <div className="flex-1">
        <ProductListRow
          product={product as unknown as Product}
          leftBadge={<RankBadge rank={rank} />}
        />
      </div>
      {showDiff && (
        <div className="pr-4">
          <DiffIndicator rankDiff={product.rankDiff} />
        </div>
      )}
    </div>
  );
}
