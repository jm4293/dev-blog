'use client';

import { usePathname } from 'next/navigation';
import { useToast } from '@/hooks';
import { useLoginModal, useUser } from '@/features/auth';
import { events } from '@/lib/gtag';
import { useAddBookmark, useRemoveBookmark } from './index';

export function useBookmarkToggle(postId: string, isBookmarked: boolean) {
  const { data: user } = useUser();
  const isLoggedIn = !!user;

  const pathname = usePathname();
  const { showToast } = useToast();

  const addBookmarkMutation = useAddBookmark();
  const removeBookmarkMutation = useRemoveBookmark();

  const isLoading = addBookmarkMutation.isPending || removeBookmarkMutation.isPending;

  const { openLoginModal } = useLoginModal();

  const toggleBookmark = () => {
    // 로그인 여부 확인 중(undefined)에는 아무 동작도 하지 않는다
    if (user === undefined) {
      return;
    }

    // 비로그인: 로그인 모달을 바로 연다 (로그인 후 지금 보던 페이지로 복귀)
    if (!isLoggedIn) {
      openLoginModal(pathname, 'bookmark');
      return;
    }

    if (isBookmarked) {
      removeBookmarkMutation.mutate(postId, {
        // /bookmarks 목록도 같은 쿼리 캐시를 쓰므로 낙관적 갱신만으로 카드/개수가 즉시 사라진다
        onSuccess: () => {
          events.removeBookmark();
          showToast({ message: '즐겨찾기에서 제거했습니다.', type: 'success', duration: 2000 });
        },
        onError: () => {
          showToast({ message: '즐겨찾기 제거에 실패했습니다. 다시 시도해주세요.', type: 'error', duration: 3000 });
        },
      });
    } else {
      addBookmarkMutation.mutate(postId, {
        onSuccess: () => {
          events.addBookmark();
          showToast({ message: '즐겨찾기에 저장했습니다.', type: 'success', duration: 2000 });
        },
        onError: () => {
          showToast({ message: '즐겨찾기 저장에 실패했습니다. 다시 시도해주세요.', type: 'error', duration: 3000 });
        },
      });
    }
  };

  return {
    isBookmarked,
    isLoading,
    toggleBookmark,
  };
}
