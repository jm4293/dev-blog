'use client';

import { ComponentProps, useState } from 'react';
import Link from 'next/link';

type HoverPrefetchLinkProps = Omit<ComponentProps<typeof Link>, 'prefetch'> & {
  /** true면 마우스를 올려도 미리 받지 않는다 (예: 비로그인 상태의 로그인 전용 메뉴) */
  disablePrefetch?: boolean;
};

/**
 * 화면에 보이기만 해도 미리 받는 기본 Link 대신, 마우스를 올리거나 포커스·터치할 때만 미리 받는 링크
 *
 * 모든 페이지에 깔리는 메뉴·푸터 링크가 기본 Link면 페이지를 열 때마다 RSC 요청이 수십 건 더 나가
 * Cloudflare Workers 무료 플랜의 하루 요청 한도를 빠르게 쓴다. (Next 공식 문서의 HoverPrefetchLink 방식)
 */
export function HoverPrefetchLink({
  disablePrefetch = false,
  onMouseEnter,
  onFocus,
  onTouchStart,
  ...props
}: HoverPrefetchLinkProps) {
  const [active, setActive] = useState(false);
  const activate = () => {
    if (!disablePrefetch) setActive(true);
  };

  return (
    <Link
      {...props}
      prefetch={active && !disablePrefetch ? null : false}
      onMouseEnter={(event) => {
        activate();
        onMouseEnter?.(event);
      }}
      onFocus={(event) => {
        activate();
        onFocus?.(event);
      }}
      onTouchStart={(event) => {
        activate();
        onTouchStart?.(event);
      }}
    />
  );
}
