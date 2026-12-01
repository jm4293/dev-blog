import { BookOpen } from 'lucide-react';
import { EmptyState } from '@/components/ui';

export function RecentViewsEmpty() {
  return (
    <EmptyState
      icon={BookOpen}
      title="아직 읽은 글이 없습니다"
      description="글을 읽으면 여기에 기록이 쌓여 다시 찾아보기 쉬워져요."
      actionLabel="최신 글 보러 가기"
      actionHref="/posts"
    />
  );
}
