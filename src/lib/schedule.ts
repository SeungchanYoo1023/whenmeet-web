import { ensureAnonymousSession } from './createRoom';
import { getSupabase } from './supabase';

export type ScheduleInfo = {
  sessionId: string; roomId: string; status: 'collecting' | 'confirmed' | 'cancelled';
  memberId: string; ownerMemberId: string;
  confirmedDate: string | null; timeText: string; placeText: string; memo: string;
};
const labels: Record<string, string> = {
  FORBIDDEN: '모임원만 조회할 수 있고, 일정 변경은 모임장만 가능해요.',
  INVALID_STATUS: '일정 상태가 변경됐어요. 새로고침해 주세요.',
  INVALID_INPUT: '날짜 또는 입력 내용을 확인해 주세요.',
  DATE_OUT_OF_RANGE: '이 회차에서 확정할 수 있는 날짜 범위를 벗어났어요.',
  SCHEDULE_FAILED: '일정 DB 처리에 실패했어요. Supabase Edge Function의 schedule 로그를 확인해 주세요.',
  SCHEDULE_DB_ERROR: '일정 DB 오류가 발생했어요. Supabase Edge Function의 schedule 로그를 확인해 주세요.',
};
async function callSchedule<T>(input: Record<string, unknown>): Promise<T> {
  await ensureAnonymousSession();
  const { data, error } = await getSupabase().functions.invoke('schedule', { body: input });
  if (error) {
    let code = '';
    if (error.context instanceof Response) {
      try { code = ((await error.context.json()) as {error?: string}).error || ''; }
      catch { /* 응답 본문이 JSON이 아닐 수도 있습니다. */ }
    }
    const suffix = error.context instanceof Response ? `HTTP ${error.context.status}` : 'NETWORK_ERROR';
    throw new Error(`${labels[code] ?? '일정 API 요청이 실패했어요.'} (${code || suffix})`);
  }
  return data as T;
}
export const readSchedule = (sessionId: string) => callSchedule<ScheduleInfo>({ action: 'read', sessionId });
export const saveSchedule = (input: { sessionId: string; date: string; timeText: string; placeText: string; memo: string }) =>
  callSchedule<{status: 'confirmed'}>({ action: 'save', ...input });
export const reopenSchedule = (sessionId: string) => callSchedule<{status: 'collecting'}>({ action: 'reopen', sessionId });
