'use client';

import { useIsBookmarked } from '@/features/bookmarks';
import { useViewedPostIds } from '@/features/recent-views';
import { PostWithCompany } from '@/supabase/types.supabase';
import { useNewPostThreshold } from '../hooks/use-new-post-threshold';
import { PostCard } from './post-card';

interface PostListProps {
  posts: PostWithCompany[];
  /** 'scroll': 모바일에서 가로로 넘겨 보는 한 줄 목록 (데스크톱은 그리드 그대로) */
  layout?: 'grid' | 'scroll';
  /** false면 카드의 회사 로고·이름을 숨긴다 (회사 랜딩용) */
  showCompany?: boolean;
  /** GA 클릭 이벤트의 목록 구분 — 생략하면 주소로 판단 */
  source?: string;
}

export function PostList({ posts, layout = 'grid', showCompany = true, source }: PostListProps) {
  // 북마크/읽음/새 글 여부는 리스트 레벨에서 한 번만 계산하여 카드별로 전달
  const isBookmarked = useIsBookmarked();
  const isViewed = useViewedPostIds();
  const newThreshold = useNewPostThreshold();

  const isNew = (post: PostWithCompany) =>
    newThreshold != null && post.published_at != null && new Date(post.published_at) > newThreshold;

  const isScroll = layout === 'scroll';

  return (
    <section
      className={
        isScroll
          ? // 모바일: 가로 스냅 스크롤 (카드 hover 시 위로 뜨는 여백 pt-1) / md 이상: 일반 그리드
            '-mx-4 flex snap-x snap-mandatory scroll-px-4 gap-4 overflow-x-auto px-4 pb-2 pt-1 md:mx-0 md:grid md:grid-cols-2 md:gap-6 md:overflow-visible md:px-0 md:pb-0 md:pt-0 lg:grid-cols-3'
          : 'grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3'
      }
    >
      {posts.map((post) => (
        <div key={post.id} className={isScroll ? 'w-[82%] shrink-0 snap-start md:w-auto' : 'contents'}>
          <PostCard
            post={post}
            isBookmarked={isBookmarked(post.id)}
            isViewed={isViewed(post.id)}
            isNew={isNew(post)}
            showCompany={showCompany}
            source={source}
          />
        </div>
      ))}
    </section>
  );
}
