'use client';

import { useBookmarkToggle } from '@/features/bookmarks';
import { useAddRecentView } from '@/features/recent-views';
import { events } from '@/lib/gtag';
import { createSupabaseClient } from '@/supabase/client.supabase';
import type { PostWithCompany } from '@/supabase/types.supabase';

/** source: 주소로 알 수 없는 목록(인기 글 섹션 등)만 지정 — GA click_post의 list_source */
export function usePostCardInteractions(post: PostWithCompany, isBookmarked: boolean, source?: string) {
  const bookmark = useBookmarkToggle(post.id, isBookmarked);
  const addRecentView = useAddRecentView();

  const handlePostClick = () => {
    addRecentView.mutate(post);
    events.clickPost({ company: post.company.name, title: post.title, tags: post.tags || [], source });

    // 조회수 기록 (트렌딩 집계용) — 실패해도 사용자 경험에 영향 없음
    const supabase = createSupabaseClient();
    void supabase.rpc('increment_post_view', { p_post_id: post.id }).then(
      () => undefined,
      () => undefined,
    );
  };

  return {
    bookmark,
    handlePostClick,
  };
}
