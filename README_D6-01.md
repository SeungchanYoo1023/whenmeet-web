# 언제모여 D6-01: 실제 익명 인증 + 모임 생성 연동

## 1. 기존 UI v1.1에서 변경한 부분

- `src/lib/supabase.ts`: 공개 키 기반 Supabase 클라이언트, 브라우저 세션 유지
- `src/lib/createRoom.ts`: 익명 로그인 후 `create-room` Edge Function 호출
- `src/pages/CreatePage.tsx`: 진짜 DB 모임 생성, 초대 링크·복구 코드 일회성 표시
- `src/pages/RoomPage.tsx`: 서버 연동이 되지 않은 UI 동작에 명확한 안내 표시
- `src/data/mock.ts`: 화면 표시용 서버 생성 방 식별자

## 2. VS Code에서 실행

```powershell
npm install
Copy-Item .env.example .env.local
```

`.env.local`에 본인의 **whenmeet_dev** 프로젝트 기본 URL과 Publishable Key를 넣으세요.
`/rest/v1/`은 붙이지 마세요. 관리자 `service_role` 키를 넣으면 안 됩니다.

```powershell
npm run build
npm run dev
```

`http://localhost:5173/create`에서 모임명·닉네임을 입력하고 생성 버튼을 누르세요.

## 3. 확인 항목

1. 생성 버튼 클릭 시 익명 인증 → `create-room` 실행
2. 성공 시 DB UUID와 실제 초대 토큰, 복구 코드를 한 번 표시
3. Supabase SQL Editor에서 조회:

```sql
SELECT id, name, created_at FROM public.rooms ORDER BY created_at DESC LIMIT 5;
```

4. 두 번 클릭했을 때 중복 요청이 발생하지 않도록 버튼 비활성화

## 4. 아직 구현되지 않은 부분 (중요)

- 내 모임 목록은 현재 브라우저에 있는 **UI 캐시**이며 서버에서 가져오지 않습니다.
- 방 화면 달력/투표/설정은 서버 데이터와 연결하지 않았습니다. 저장되지 않습니다.
- 생성 완료 화면을 떠나면 복구 코드 원문을 다시 보여줄 수 없습니다.
- 복사한 초대 링크는 실제 토큰을 사용하지만, **React 참여 화면은 아직 서버 `join-room`과 연결하지 않았으므로 링크만으로 가입할 수 없습니다.**
- 실제 방 재조회/모임 목록 API와 초대 코드 재복사 기능은 다음 단계에서 구현해야 합니다.
- 개발 서버나 브라우저에서 service-role 키, JWT, 복구 코드/초대 토큰을 로그에 출력하지 마세요.

## 5. 참고

실제 React와 서버 로직을 섞지 않기 위해 `src/lib/`에 API 호출을 따로 모았습니다.
기존 작성된 화면/주석은 유지하고 모임 생성 화면만 실제 서버 기능으로 교체했습니다.
