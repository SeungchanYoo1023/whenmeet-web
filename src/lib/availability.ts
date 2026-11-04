import { ensureAnonymousSession } from './createRoom';
import { getSupabase } from './supabase';
import type { Room, Member } from '../data/mock';

// [서버 응답] DB에서 계산된 활성 참여자·날짜별 선택자 목록을 받아요.
type ApiMember = { memberId: string; nickname: string; displayNumber: number };
type ApiDay = { date: string; count: number; members: ApiMember[] };
type AvailabilityResponse = {
  roomId: string;
  sessionId: string;
  memberId: string;
  status: Room['status'];
  activeCount: number;
  members: ApiMember[];
  days: ApiDay[];
  top3: Array<{ date: string; count: number }>;
  myDates: string[];
};

const messages: Record<string, string> = {
  SESSION_CLOSED: '확정되거나 종료된 일정은 변경할 수 없어요.',
  FORBIDDEN: '이 모임에 접근할 권한이 없어요.',
  NOT_FOUND: '일정 정보를 찾을 수 없어요.',
  INVALID_SESSION: '로그인 정보가 만료됐어요. 다시 접속해 주세요.',
  READ_FAILED: '날짜 선택 현황을 불러오지 못했어요.',
  VOTE_FAILED: '선택 내용을 저장하지 못했어요.',
};

// [인증 API 호출] 현재 로그인된 사용자 JWT를 Supabase SDK가 자동으로 전달해요.
async function invoke<T>(name: string, body: Record<string, unknown>): Promise<T> {
  await ensureAnonymousSession();
  const { data, error } = await getSupabase().functions.invoke(name, { body });
  if (error) {
    let code = '';
    if (error.context instanceof Response) {
      try { code = (await error.context.json() as { error?: string }).error || ''; }
      catch { /* 서버 비밀값은 사용자에게 표시하지 않습니다. */ }
    }
    throw new Error(messages[code] || `서버 요청에 실패했어요. (${code || name})`);
  }
  return data as T;
}

export async function readAvailability(sessionId: string): Promise<AvailabilityResponse> {
  const data = await invoke<AvailabilityResponse>('read-availability', { sessionId });
  if (!data || !Array.isArray(data.members) || !Array.isArray(data.days)) {
    throw new Error('서버 날짜 조회 형식이 잘못됐어요.');
  }
  return data;
}

export async function voteDate(
  sessionId: string,
  action: 'select' | 'unselect' | 'clear',
  date?: string,
): Promise<void> {
  await invoke('vote-date', action === 'clear'
    ? { sessionId, action }
    : { sessionId, action, date });
}

// [UI 변환] 현재 UI의 달력/참여자별 색상 컴포넌트를 그대로 재사용해요.
export function fromAvailability(room: Room, data: AvailabilityResponse): Room {
  const members: Member[] = data.members.map((member) => ({
    id: member.memberId,
    nickname: member.nickname,
    no: member.displayNumber,
    submitted: false, // [주의] 조회 API에 제출 완료 플래그가 없어 미표시합니다.
  }));
  const available: Record<string, string[]> = {};
  for (const day of data.days) {
    available[day.date] = day.members.map((member) => member.memberId);
  }
  return {
    ...room,
    status: data.status,
    members,
    available,
    sessionId: data.sessionId,
    backend: 'supabase',
  };
}
