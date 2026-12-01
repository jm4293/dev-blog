'use client';

import { ArrowLeft } from 'lucide-react';

interface BackButtonProps {
  className?: string;
  children?: React.ReactNode;
}

/** 브라우저 히스토리의 이전 페이지로 이동 (서버 컴포넌트 페이지에서 쓰기 위한 최소 클라이언트 버튼) */
export function BackButton({ className, children = '이전 페이지' }: BackButtonProps) {
  return (
    <button onClick={() => window.history.back()} className={className}>
      <span className="flex items-center justify-center gap-2">
        <ArrowLeft className="h-4 w-4" />
        {children}
      </span>
    </button>
  );
}
