import { ensureAnonymousSession } from './createRoom';
import { getSupabase } from './supabase';

// [서버 확정] 로그인 사용자의 JWT는 Supabase SDK가 전달합니다.
export type ConfirmResult = {
  status: 'confirmed' | 'cancelled';
  selectedCount?: number;
  activeCount?: number;
  submittedCount?: number;
  zeroVoteWarning?: boolean;
};

type ConfirmInput = {
  sessionId: string;
  action: 'confirm' | 'cancel';
  date?: string;
  timeText?: string;
  placeText?: string;
  cancelReason?: string;
};

const errorMessages: Record<string, string> = {
  FORBIDDEN: '모임장만 이 작업을 할 수 있어요.',
  NOT_FOUND: '해당 일정 회차를 찾을 수 없어요.',
  INVALID_STATUS: '이미 확정하거나 종료한 일정이에요. 상태를 새로고침해 주세요.',
  INVALID_INPUT: '날짜 또는 입력 내용을 확인해 주세요.',
  AUTH_REQUIRED: '로그인이 필요해요.',
  INVALID_SESSION: '인증이 만료되었어요. 다시 접속해 주세요.',
  CONFIRM_FAILED: '서버에서 일정 상태를 변경하지 못했어요.',
};

export async function confirmSession(input: ConfirmInput): Promise<ConfirmResult> {
  await ensureAnonymousSession();
  const { data, error } = await getSupabase().functions.invoke('confirm-session', {
    body: input,
  });
  if (error) {
    let code = '';
    if (error.context instanceof Response) {
      try {
        const body = await error.context.json() as { error?: string };
        code = body.error ?? '';
      } catch { /* [오류] 서버 응답이 JSON이 아니어도 민감한 내용을 노출하지 않습니다. */ }
    }
    throw new Error(errorMessages[code] ?? `일정 변경에 실패했어요. (${code || 'NETWORK_ERROR'})`);
  }
  if (!data || (data.status !== 'confirmed' && data.status !== 'cancelled')) {
    throw new Error('서버 응답의 일정 상태가 올바르지 않아요.');
  }
  return data as ConfirmResult;
}
