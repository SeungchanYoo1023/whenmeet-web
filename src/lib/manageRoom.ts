import { ensureAnonymousSession } from './createRoom';
import { getSupabase } from './supabase';

const errorMessages: Record<string, string> = {
  FORBIDDEN: '이 모임을 관리할 권한이 없어요.',
  OWNER_MUST_DELETE_OR_TRANSFER: '모임장은 먼저 모임장을 양도하거나 모임을 삭제해야 해요.',
  NOT_FOUND: '이미 삭제된 모임이거나 찾을 수 없어요.',
  ROOM_MANAGEMENT_DB_ERROR: '모임 관리 DB 오류가 발생했어요. 서버 로그를 확인해 주세요.',
};

export async function manageRoom(roomId: string, action: 'leave' | 'delete') {
  await ensureAnonymousSession();
  const { data, error } = await getSupabase().functions.invoke('manage-room', {
    body: { roomId, action },
  });
  if (error) {
    let code = 'NETWORK_ERROR';
    if (error.context instanceof Response) {
      try {
        code = ((await error.context.json()) as { error?: string }).error ?? 'REQUEST_FAILED';
      } catch { code = `HTTP_${error.context.status}`; }
    }
    throw new Error(errorMessages[code] ?? `모임 처리 실패 (${code})`);
  }
  if (!(data as { success?: boolean } | null)?.success) {
    throw new Error('서버에서 처리 완료를 확인하지 못했어요.');
  }
}
