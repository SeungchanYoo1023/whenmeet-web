import { ensureAnonymousSession } from './createRoom';
import { getSupabase } from './supabase';

export type ScheduleAckMember = {
  memberId: string;
  nickname: string;
  acknowledged: boolean;
};

export type ScheduleAckInfo = {
  status: 'collecting' | 'confirmed' | 'cancelled';
  revision: number;
  memberId: string;
  ownerMemberId: string;
  acknowledgedCount: number;
  activeCount: number;
  members: ScheduleAckMember[];
};

const labels: Record<string, string> = {
  FORBIDDEN: '현재 모임 참여자만 확인할 수 있어요.',
  NOT_FOUND: '일정을 찾지 못했어요.',
  INVALID_STATUS: '현재 확정된 일정이 없어요.',
  ACK_DB_ERROR: '확인 상태 DB 저장에 실패했어요.',
};

async function callAck(sessionId: string, action: 'read' | 'ack'): Promise<ScheduleAckInfo> {
  await ensureAnonymousSession();
  const { data, error } = await getSupabase().functions.invoke('schedule-ack', {
    body: { sessionId, action },
  });
  if (error) {
    let errorCode = '';
    if (error.context instanceof Response) {
      try {
        errorCode = ((await error.context.json()) as { error?: string }).error ?? '';
      } catch { /* 응답 본문이 JSON이 아닐 수 있습니다. */ }
    }
    throw new Error(labels[errorCode] ?? `일정 확인 API 오류 (${errorCode || 'NETWORK_ERROR'})`);
  }
  return data as ScheduleAckInfo;
}

export const readScheduleAck = (sessionId: string) => callAck(sessionId, 'read');
export const acknowledgeSchedule = (sessionId: string) => callAck(sessionId, 'ack');
