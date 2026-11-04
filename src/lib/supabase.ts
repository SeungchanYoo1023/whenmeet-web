import { createClient, type SupabaseClient } from '@supabase/supabase-js';

// [설정] 공개용 프로젝트 URL/Publishable Key만 읽습니다. 관리자 키는 넣지 마세요.
const url = import.meta.env.VITE_SUPABASE_URL?.trim();
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim();

// [연결] 설정을 입력하기 전에도 다른 UI 페이지를 볼 수 있도록 지연 생성합니다.
let cached: SupabaseClient | null = null;

export function getSupabase(): SupabaseClient {
  if (!url || !key || !/^https:\/\/.+\.supabase\.co\/?$/.test(url)) {
    throw new Error('Supabase 설정을 확인해 주세요. .env.local의 프로젝트 URL과 공개 키가 필요해요.');
  }

  if (!cached) {
    cached = createClient(url, key, {
      auth: {
        persistSession: true, // [익명 인증] 같은 브라우저의 새로고침에도 사용자 세션 유지
        autoRefreshToken: true,
        detectSessionInUrl: false,
      },
    });
  }

  return cached;
}
