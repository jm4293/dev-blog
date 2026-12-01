import { atom } from 'jotai';

export interface Toast {
  id: string;
  message: string;
  type: 'success' | 'error' | 'info';
  duration?: number;
}

// 토스트 목록 atom
export const toastsAtom = atom<Toast[]>([]);

let toastSeq = 0;

// 토스트 추가 atom (write-only derived atom)
export const addToastAtom = atom(null, (get, set, toast: Omit<Toast, 'id'>) => {
  // Date.now()만 쓰면 같은 ms에 연달아 호출될 때 id가 겹치므로 순번을 붙인다
  const id = `${Date.now()}-${toastSeq++}`;
  const newToast: Toast = { id, ...toast };

  // 같은 내용의 알림이 이미 떠 있으면 쌓지 않고 새것으로 교체한다
  // (하트를 연달아 누를 때 같은 문구가 여러 줄 쌓여 화면을 가리던 문제)
  set(toastsAtom, (prev) => [
    ...prev.filter((item) => !(item.message === toast.message && item.type === toast.type)),
    newToast,
  ]);

  // 자동 제거
  if (toast.duration !== 0) {
    setTimeout(() => {
      set(removeToastAtom, id);
    }, toast.duration ?? 3000);
  }
});

// 토스트 제거 atom (write-only derived atom)
export const removeToastAtom = atom(null, (get, set, id: string) => {
  set(toastsAtom, (prev) => prev.filter((toast) => toast.id !== id));
});

// showToast 편의 함수용 atom (선택사항)
export const showToastAtom = atom(
  null,
  (
    get,
    set,
    {
      message,
      type = 'info',
      duration = 3000,
    }: { message: string; type?: 'success' | 'error' | 'info'; duration?: number },
  ) => {
    set(addToastAtom, { message, type, duration });
  },
);
