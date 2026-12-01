import { cn } from '@/utils';
import { Heart } from 'lucide-react';

interface BookmarkButtonProps {
  isBookmarked: boolean;
  isLoading: boolean;
  onToggle: (e: React.MouseEvent) => void;
}

export function BookmarkButton({ isBookmarked, isLoading, onToggle }: BookmarkButtonProps) {
  return (
    <div className="relative">
      {/* 낙관적 업데이트로 즉시 반영되므로 진행 중에도 버튼을 잠그지 않는다 */}
      <button
        onClick={onToggle}
        aria-busy={isLoading}
        aria-label={isBookmarked ? '즐겨찾기 제거' : '즐겨찾기 추가'}
        aria-pressed={isBookmarked}
        className="rounded-lg p-2 transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground/30"
        title={isBookmarked ? '즐겨찾기 제거' : '즐겨찾기 추가'}
      >
        <Heart
          aria-hidden="true"
          className={cn(
            'h-5 w-5 transition-colors',
            isBookmarked ? 'fill-destructive text-destructive' : 'text-muted-foreground',
          )}
        />
      </button>
    </div>
  );
}
