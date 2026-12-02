'use client';

import { useCallback } from 'react';
import { loginModalAtom } from '@/atoms';
import { useSetAtom } from 'jotai';
import { events } from '@/lib/gtag';

/**
 * 로그인 모달 열기/닫기
 *
 * 로그인은 별도 페이지 없이 (pages) 레이아웃에 떠 있는 모달 하나로 처리한다.
 */
export function useLoginModal() {
  const setState = useSetAtom(loginModalAtom);

  // next: 로그인 완료 후 돌아갈 내부 경로 (생략하면 /posts)
  // source: 어디서 열었는지 (GA login_open의 login_source)
  const openLoginModal = useCallback(
    (next?: string, source: string = 'menu') => {
      events.loginOpen(source);
      setState({ open: true, next });
    },
    [setState],
  );
  const closeLoginModal = useCallback(() => setState({ open: false }), [setState]);

  return { openLoginModal, closeLoginModal };
}
