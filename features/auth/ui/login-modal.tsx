'use client';

import { Suspense, useCallback, useEffect } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { loginModalAtom } from '@/atoms';
import { useFocusTrap } from '@/hooks';
import { isSafeRedirectPath } from '@/utils';
import { useAtom, useSetAtom } from 'jotai';
import { Code2, X } from 'lucide-react';
import { consumeLoginPending, events } from '@/lib/gtag';
import { useUser } from '../hooks/use-user';
import { LoginCard } from './login-card';

const TITLE_ID = 'login-modal-title';

/**
 * URL로 로그인 모달 열기 — `?login=1[&redirect=/경로][&error=코드]`
 *
 * 서버 쪽(보호 라우트 proxy, OAuth 콜백 실패, 옛 /auth/login 주소)은 모달을 직접 열 수 없으므로
 * 이 쿼리를 붙여 리다이렉트한다. 읽은 뒤에는 주소에서 지워 새로고침·뒤로가기로 다시 뜨지 않게 한다.
 */
function LoginModalUrlListener() {
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();
  const { data: user, isPending } = useUser();
  const setState = useSetAtom(loginModalAtom);

  useEffect(() => {
    // 로그인 여부가 확정된 뒤에 판단 (이미 로그인한 사용자에게 모달이 깜빡이지 않게)
    if (searchParams.get('login') !== '1' || isPending) {
      return;
    }

    // 오픈 리다이렉트 방지: 내부 경로만 허용
    const redirect = searchParams.get('redirect');
    const next = isSafeRedirectPath(redirect) ? redirect : undefined;
    const callbackError = searchParams.get('error') ?? undefined;

    const rest = new URLSearchParams(searchParams.toString());
    rest.delete('login');
    rest.delete('redirect');
    rest.delete('error');
    const cleanUrl = rest.size > 0 ? `${pathname}?${rest.toString()}` : pathname;

    if (user) {
      // 이미 로그인된 상태면 모달 없이 원래 가려던 곳으로
      router.replace(next ?? cleanUrl);
      return;
    }

    events.loginOpen(callbackError ? 'callback_error' : 'redirect');
    setState({ open: true, next, callbackError });
    window.history.replaceState(null, '', cleanUrl);
  }, [searchParams, pathname, router, user, isPending, setState]);

  // GitHub을 다녀온 뒤 로그인된 상태로 돌아왔으면 "로그인 완료"를 한 번 기록
  useEffect(() => {
    if (user && consumeLoginPending()) {
      events.login();
    }
  }, [user]);

  return null;
}

function LoginModalDialog() {
  const [state, setState] = useAtom(loginModalAtom);
  const { data: user } = useUser();

  // 로그인된 사용자에게는 띄우지 않는다
  const open = state.open && !user;
  const dialogRef = useFocusTrap<HTMLDivElement>(open);

  const close = useCallback(() => setState({ open: false }), [setState]);

  useEffect(() => {
    if (!open) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        close();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, close]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
      onClick={close}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={TITLE_ID}
        tabIndex={-1}
        onClick={(event) => event.stopPropagation()}
        className="relative w-full max-w-md animate-fade-in rounded-2xl border border-border bg-card p-7 shadow-2xl"
      >
        {/* 브랜드 헤더 — 어느 사이트에 로그인하는지 한눈에 보이게 */}
        <div className="mb-6 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-foreground">
            <Code2 className="h-6 w-6 text-background" aria-hidden="true" />
          </div>
          <span className="text-lg font-bold text-foreground">devBlog.kr</span>
        </div>

        <LoginCard titleId={TITLE_ID} callbackError={state.callbackError} next={state.next} />

        <button
          onClick={close}
          aria-label="로그인 창 닫기"
          className="absolute right-4 top-4 rounded-lg p-2 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground/30"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}

/**
 * 로그인 모달 (전역) — (pages) 레이아웃에서 한 번만 렌더한다.
 *
 * 열기: useLoginModal().openLoginModal(next) 또는 `?login=1` 쿼리
 */
export function LoginModal() {
  return (
    <>
      {/* useSearchParams는 Suspense 경계가 없으면 정적 페이지 전체를 클라이언트 렌더링으로 떨어뜨린다 */}
      <Suspense fallback={null}>
        <LoginModalUrlListener />
      </Suspense>
      <LoginModalDialog />
    </>
  );
}
