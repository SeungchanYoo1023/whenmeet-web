import { ensureAnonymousSession } from './createRoom';
import { getSupabase } from './supabase';

export type ResponseState = 'submitted' | 'draft' | 'unanswered';

export type MemberResponse = {
  memberId: string;
  status: ResponseState;
  submittedAt: string | null;
  editedAt: string | null;
};

export type ResponseStatusResult = {
  memberId: string;
  mySubmitted: boolean;
  activeCount: number;
  submittedCount: number;
  members: MemberResponse[];
};

// 모든 동작은 JWT로 사용자를 식별하며, 클라이언트에서 memberId를 전송하지 않습니다.
export async function responseStatus(
  sessionId: string,
  action: 'read' | 'submit' | 'reopen' = 'read',
): Promise<ResponseStatusResult> {
  await ensureAnonymousSession();
  const { data, error } = await getSupabase().functions.invoke('response-status', {
    body: { sessionId, action },
  });
  if (error) {
    let code = '';
    if (error.context instanceof Response) {
      try {
        code = ((await error.context.json()) as { error?: string }).error ?? '';
      } catch { /* 인증 토큰이나 내부 세부 정보는 노출하지 않습니다. */ }
    }
    const messages: Record<string, string> = {
      SESSION_CLOSED: '일정 확정 후에는 응답 완료 상태를 변경할 수 없어요.',
      FORBIDDEN: '모임 참여 권한이 없어요.',
      NOT_FOUND: '모임 회차를 찾을 수 없어요.',
      RESPONSE_FAILED: '서버 응답 상태를 확인하지 못했어요.',
    };
    throw new Error(messages[code] ?? `응답 상태 요청 실패 (${code || 'NETWORK_ERROR'})`);
  }
  const result = data as ResponseStatusResult | null;
  if (!result || !Array.isArray(result.members) ||
      typeof result.submittedCount !== 'number' ||
      typeof result.activeCount !== 'number') {
    throw new Error('응답 상태 데이터 형식이 올바르지 않아요.');
  }
  return result;
}
