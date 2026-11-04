import { ensureAnonymousSession } from './createRoom';
import { getSupabase } from './supabase';

// [공개 소개] 초대 토큰의 원문은 로컬 저장소나 콘솔 로그에 남기지 않습니다.
export type InvitePreview = {
  roomId: string;
  name: string;
  intro: string;
  sessionId: string | null;
  sessionTitle: string | null;
  status: string | null;
};

export type JoinResult = {
  roomId: string;
  memberId: string;
  sessionId: string | null;
  recoveryCode?: string;
  recovered?: boolean;
};

const errors: Record<string, string> = {
  INVALID_INVITE: '초대 링크가 유효하지 않거나 만료됐어요.',
  ALREADY_MEMBER: '이미 참여 중인 계정이에요. 기존 모임 화면으로 이동해 주세요.',
  ROOM_FULL: '모임 정원이 가득 찼어요.',
  ACCOUNT_CONFLICT: '이 계정은 이미 다른 참여자로 연결되어 있어요.',
  RATE_LIMITED: '복구 시도가 많아요. 잠시 후 다시 시도해 주세요.',
  INVALID_RECOVERY: '복구 코드가 일치하지 않아요.',
  AUTH_REQUIRED: '로그인 상태를 확인하지 못했어요.',
  INVALID_SESSION: '익명 로그인 세션이 만료됐어요.',
  JOIN_ROOM_FAILED: '모임에 참여하지 못했어요.',
  RECOVERY_FAILED: '복구에 실패했어요.',
  PREVIEW_FAILED: '모임 정보를 가져오지 못했어요.',
};

// [서버 오류] Supabase FunctionsHttpError의 응답을 사용자용 메시지로 변환합니다.
async function invoke<T>(name: string, body: Record<string, unknown>): Promise<T> {
  const client = getSupabase();
  await ensureAnonymousSession();
  const { data, error } = await client.functions.invoke(name, { body });
  if (error) {
    let code = '';
    if (error.context instanceof Response) {
      try {
        const payload = (await error.context.json()) as { error?: string };
        code = payload.error ?? '';
      } catch {
        // [보안] 내부 오류 내용 또는 응답 헤더를 사용자에게 노출하지 않습니다.
      }
    }
    throw new Error(errors[code] ?? `요청에 실패했어요. (${code || name})`);
  }
  return data as T;
}

export async function previewInvite(inviteToken: string): Promise<InvitePreview> {
  const data = await invoke<InvitePreview>('preview-invite', { inviteToken });
  if (!data || typeof data.roomId !== 'string' || typeof data.name !== 'string') {
    throw new Error('초대 링크 응답 형식이 올바르지 않아요.');
  }
  return data;
}

export async function joinByInvite(inviteToken: string, nickname: string): Promise<JoinResult> {
  const data = await invoke<JoinResult>('join-room', { inviteToken, nickname });
  if (!data || typeof data.memberId !== 'string' || typeof data.recoveryCode !== 'string') {
    throw new Error('가입 응답 형식이 올바르지 않아요.');
  }
  return data;
}

export async function recoverByCode(inviteToken: string, recoveryCode: string): Promise<JoinResult> {
  const data = await invoke<JoinResult>('recover-member', { inviteToken, recoveryCode });
  if (!data || typeof data.memberId !== 'string' || data.recovered !== true) {
    throw new Error('복구 응답 형식이 올바르지 않아요.');
  }
  return data;
}
