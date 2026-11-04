import { ensureAnonymousSession } from './createRoom';
import { getSupabase } from './supabase';

type Action = 'invite' | 'rotate-recovery';

const messages: Record<string, string> = {
  FORBIDDEN: '현재 계정은 이 모임에 참여 중이지 않아요.',
  NOT_FOUND: '복구키 정보를 찾을 수 없어요.',
  NO_ACTIVE_INVITE_OR_ACCESS: '초대 링크가 없거나 이 모임에 접근할 수 없어요.',
  SERVER_NOT_CONFIGURED: '서버 비밀키 설정을 확인해 주세요.',
  INVITE_READ_FAILED: '초대 링크를 불러오지 못했어요.',
  INVITE_INTEGRITY_FAILED: '초대 링크 검증에 실패했어요.',
  RECOVERY_ROTATION_FAILED: '복구키 재발급에 실패했어요.',
};

async function invokeCredentials<T>(roomId: string, action: Action): Promise<T> {
  await ensureAnonymousSession();
  const { data, error } = await getSupabase().functions.invoke('room-credentials', {
    body: { roomId, action },
  });
  if (error) {
    let code = '';
    if (error.context instanceof Response) {
      try {
        code = ((await error.context.json()) as { error?: string }).error ?? '';
      } catch { /* 오류 응답을 읽지 못한 경우 */ }
    }
    throw new Error(messages[code] ?? `요청에 실패했어요. (${code || 'NETWORK_ERROR'})`);
  }
  return data as T;
}

export async function getRoomInviteToken(roomId: string): Promise<string> {
  const result = await invokeCredentials<{ inviteToken?: string }>(roomId, 'invite');
  if (typeof result?.inviteToken !== 'string' || !/^[\w-]{43}$/.test(result.inviteToken)) {
    throw new Error('초대 링크 응답이 올바르지 않아요.');
  }
  return result.inviteToken;
}

export async function rotateRoomRecoveryCode(roomId: string): Promise<string> {
  const result = await invokeCredentials<{ recoveryCode?: string }>(roomId, 'rotate-recovery');
  if (typeof result?.recoveryCode !== 'string' || !/^[\w-]{32}$/.test(result.recoveryCode)) {
    throw new Error('복구키 재발급 응답이 올바르지 않아요.');
  }
  return result.recoveryCode;
}
