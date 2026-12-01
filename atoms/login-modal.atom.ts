import { atom } from 'jotai';

export interface LoginModalState {
  open: boolean;
  /** 로그인 완료 후 돌아갈 내부 경로 (예: /bookmarks) */
  next?: string;
  /** OAuth 콜백 실패 시 전달되는 에러 코드 (예: auth_failed) */
  callbackError?: string;
}

export const loginModalAtom = atom<LoginModalState>({ open: false });
