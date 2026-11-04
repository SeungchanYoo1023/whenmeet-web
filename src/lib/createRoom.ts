import { getSupabase } from './supabase';
import type { Session } from '@supabase/supabase-js';

// [서버 응답] DB 함수가 생성한 실제 ID와 한 번만 발급되는 비밀값입니다.
export type CreatedRoom = {
  roomId: string;
  memberId: string;
  sessionId: string;
  inviteToken: string;
  recoveryCode: string;
};

export type CreateRoomInput = {
  name: string;
  nickname: string;
  intro: string;
};

const messages: Record<string, string> = {
  AUTH_REQUIRED: '로그인 세션이 없어요. 다시 시도해 주세요.',
  INVALID_SESSION: '세션이 만료됐어요. 다시 시도해 주세요.',
  INVALID_INPUT: '입력한 모임 정보가 올바르지 않아요.',
  ROOM_LIMIT_REACHED: '현재 계정에서 생성할 수 있는 모임은 최대 10개예요.',
  CREATE_ROOM_FAILED: '모임을 저장하지 못했어요. 잠시 후 다시 시도해 주세요.',
  SERVER_NOT_CONFIGURED: '서버 설정에 문제가 있어요. 관리자에게 문의해 주세요.',
};

// [인증] React StrictMode의 중복 effect도 한 번의 익명 계정 생성으로 합칩니다.
let inFlightSession: Promise<Session> | null = null;
export function ensureAnonymousSession(): Promise<Session> {
  if (!inFlightSession) {
    inFlightSession = (async () => {
      const supabase = getSupabase();
      const { data: existing, error: sessionError } = await supabase.auth.getSession();
      if (sessionError) throw new Error('로그인 상태를 확인하지 못했어요.');
      if (existing.session) return existing.session;

      const { data, error } = await supabase.auth.signInAnonymously();
      if (error || !data.session) {
        throw new Error(error?.message ?? '익명 로그인에 실패했어요.');
      }
      return data.session;
    })().finally(() => { inFlightSession = null; });
  }
  return inFlightSession;
}

// [방 생성] Supabase Edge Function 호출. 비밀값은 로그/브라우저 저장소에 넣지 않습니다.
export async function createRoomOnServer(input: CreateRoomInput): Promise<CreatedRoom> {
  const supabase = getSupabase();
  await ensureAnonymousSession();

  const { data, error } = await supabase.functions.invoke('create-room', {
    body: {
      name: input.name,
      nickname: input.nickname,
      intro: input.intro,
      sessionTitle: input.name,
    },
  });

  if (error) {
    let code = 'CREATE_ROOM_FAILED';
    if (error.context instanceof Response) {
      try {
        const payload = await error.context.json() as { error?: string };
        code = payload.error ?? code;
      } catch { /* [보안] 서버 상세 오류 내용은 화면에 노출하지 않습니다. */ }
    }
    throw new Error(messages[code] ?? `모임 생성에 실패했어요. (${code})`);
  }

  if (!data || typeof data.roomId !== 'string' ||
      typeof data.memberId !== 'string' || typeof data.sessionId !== 'string' ||
      typeof data.inviteToken !== 'string' || typeof data.recoveryCode !== 'string') {
    throw new Error('모임 생성 응답이 올바르지 않아요.');
  }

  return data as CreatedRoom;
}
