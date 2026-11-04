import { ensureAnonymousSession } from './createRoom';
import { getSupabase } from './supabase';

export type PreferenceAction = 'read' | 'preferred' | 'unavailable' | 'clear' | 'clear_all';
export type PreferenceResult = {
  memberId: string;
  sessionId: string;
  days: Array<{ date: string; memberIds: string[]; count: number }>;
  myUnavailableDates: string[];
  changed: boolean;
};

export async function datePreference(
  sessionId: string,
  action: PreferenceAction = 'read',
  date?: string,
): Promise<PreferenceResult> {
  await ensureAnonymousSession();
  const { data, error } = await getSupabase().functions.invoke('date-preference', {
    body: { sessionId, action, ...(date ? { date } : {}) },
  });
  if (error) {
    let code = '';
    if (error.context instanceof Response) {
      try { code = ((await error.context.json()) as { error?: string }).error ?? ''; }
      catch { /* 인증 정보는 출력하지 않습니다. */ }
    }
    const messages: Record<string, string> = {
      SESSION_CLOSED: '확정된 모임에서는 날짜 응답을 변경할 수 없어요.',
      INVALID_DATE: '오늘 이후 날짜만 선택할 수 있어요.',
      FORBIDDEN: '모임 참여 권한이 없어요.',
      NOT_FOUND: '회차 정보를 찾을 수 없어요.',
      PREFERENCE_FAILED: '날짜 응답을 저장하지 못했어요.',
    };
    throw new Error(messages[code] ?? `날짜 응답 API 오류 (${code || 'NETWORK_ERROR'})`);
  }
  const result = data as PreferenceResult | null;
  if (!result || !Array.isArray(result.days)) {
    throw new Error('날짜 응답의 서버 데이터 형식이 잘못됐어요.');
  }
  return result;
}

export function unavailableByDate(result: PreferenceResult): Record<string, string[]> {
  return Object.fromEntries(result.days.map((day) => [day.date, day.memberIds]));
}
