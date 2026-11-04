# 언제모여? — PRD v0.4 반응형 웹 UI

> **UI 데모 전용**: Supabase 인증, 데이터베이스, Edge API, 실제 초대 토큰·복구 코드는 연결되지 않았습니다. 데모 데이터를 실제 운영에 사용하면 안 됩니다.

## 실행
```bash
npm install
npm run dev
```
브라우저에서 Vite가 안내하는 `http://localhost:5173` 접속.

## 빌드
```bash
npm run build
npm run preview
```

## 페이지
- `/` 서비스 소개
- `/rooms` 내 모임 목록
- `/create` 새 모임 생성
- `/join/demo-invite` 초대 입장 (기존/신규 UI)
- `/rooms/demo-room` 달력, 날짜 조회·선택, 상세, TOP 3, 응답 완료
- `/rooms/demo-room/confirm` 모임장 일정 확정

## 직접 수정할 곳
| 파일 | 역할 |
|---|---|
| `src/styles/global.css` | 디자인 색상, 반응형 크기, 카드/버튼/달력 스타일 |
| `public/brand-logo.png` | 선택한 2번 로고 원본 |
| `src/components/Layout.tsx` | 상단 로고·내비게이션 |
| `src/components/CalendarGrid.tsx` | 날짜 달력 |
| `src/components/DateDetail.tsx` | PC 날짜 패널 / 모바일 바텀시트 |
| `src/components/TopDates.tsx` | 추천 날짜 TOP 3 |
| `src/components/RoomMenu.tsx` | 복구 코드 메뉴 |
| `src/pages/` | 홈, 모임 목록, 생성, 입장, 모임, 확정 화면 |
| `src/data/mock.ts` | 테스트용 방·멤버·날짜 데이터 |
| `src/context/RoomsContext.tsx` | 데모 상태 저장소 (새로고침 시 초기화) |

## 실제 배포 전 반드시 구현
1. `useRooms` 메모리 상태를 Edge API 및 인증 상태로 교체.
2. 방 생성/가입/복구/날짜 저장/확정에 서버 권한·입력·경합 검증.
3. 초대 링크와 개인 복구 코드를 클라이언트에서 생성하거나 저장하지 않기.
4. 0명/미완료 경고 + 날짜 확정 SQL 트랜잭션 + 불변 snapshot 구현.
5. 시간 기준 KST 오늘 이후만 후보 허용하도록 서버와 클라이언트 처리.
6. Playwright E2E, 접근성, 320/360/390/768/1024/1440 px, iOS/Android 실기기 검증.

## 기술
Vite / React / TypeScript / React Router / lucide-react / 순수 CSS.
현재 UI는 PRD와 일치하는 디자인을 우선해 CSS로 작성했습니다. 기존 PRD의 Tailwind CSS 도입은 실제 통합 단계에서 진행할 수 있습니다.


## 로고 깨짐 수정 (헤더)
- `public/brand-logo.png`: 원본 2번 로고 전체 이미지 보존
- `public/brand-symbol.png`: 원본에서 아이콘만 잘라 여백과 배경을 제거한 헤더용 이미지
- `src/components/Layout.tsx`: 이미지 심볼 + 실제 텍스트 `언제모여?` 사용
- `src/styles/global.css`: `.brand .brand-symbol` 크기 설정 (PC 40px / 모바일 34px)
- 변경한 파일을 기존 프로젝트에 덮어쓰고 `npm run dev`로 확인합니다.

## 날짜 범위 선택 정책 (UI 수정)

- `src/pages/CreatePage.tsx`: **기본은 날짜 미설정**으로 생성. 체크박스를 켜면 1~31일 날짜 범위를 입력합니다.
- `src/components/DateRangeSetup.tsx`: 날짜를 설정하지 않고 만든 모임방에서 모임장이 나중에 범위를 설정합니다.
- `src/utils/dateRange.ts`: 시작 날짜와 마지막 날짜를 포함한 31일 검증 로직입니다.
- 문구: **"날짜 범위 선택은 최대 31일까지입니다."**
- 주의: 현재 데모는 데이터가 메모리에만 저장됩니다. DB 및 API에서는 기존 `room_sessions` 생성 필수 규칙을 **모임방 생성과 일정 생성 분리**로 변경해야 합니다.


## v0.5 UI 변경 (2026-10-22)

- 날짜 미설정 모임: 방 입장 직후 날짜 설정 폼을 띄우지 않습니다. 모임장만 상단 `··· > 날짜 지정하기`에서 설정할 수 있습니다.
- 응답 완료/다시 확인 버튼 제거: `내가 선택한 날짜 초기화` 버튼으로 변경하며 확인 대화상자를 거칩니다.
- 달력 날짜를 누르면 **상세 조회만** 합니다. 실제 날짜 선택/해제는 PC 오른쪽 패널 또는 모바일 하단 시트의 버튼에서 수행합니다.
- 날짜 칸에 참여자별 고정 색상 점 + `선택 인원/전체 인원` 표시, 달력 하단 참여자 이름/색상 범례 추가.
- 관련 파일: `src/pages/RoomPage.tsx`, `src/components/{CalendarGrid,DateDetail,MemberColors,RoomMenu}.tsx`, `src/styles/global.css`.
- 스타일이나 역할 코드를 직접 수정할 때 검색하기 쉽도록 주석을 추가했습니다.
- 메모리 기반 데모이며 새로고침 시 상태가 초기화됩니다. 색상은 DB 저장 전 멤버 번호 기준으로 고정합니다.
- 패키지 설치가 실행 환경에서 시간 초과되어 `npm run build` 통과는 검증되지 않았습니다. 사용자 환경에서 `npm install && npm run build`를 실행해 확인하세요.


## v0.6 대시보드 업데이트
- 첨부된 UI 시안을 기반으로 `내 모임`(`/rooms`)을 대시보드 형태로 개편했습니다.
- `src/components/dashboard/`의 5개 컴포넌트로 세분화했습니다.
- 스타일 수정 위치: `src/styles/dashboard.css` (줄바꿈과 2칸 들여쓰기).
- Google 계정 연결은 모달 UI만 있으며 실제 OAuth 요청은 실행하지 않습니다.
- 초대코드 `WM-7829-JAVA`는 데모 입장만 지원합니다. 실제 코드는 Edge API 연동 이후 구현해야 합니다.
- 데모용 모임 2개 추가: `src/data/mock.ts`의 `dashboardDemoRooms`. 데이터는 저장되지 않습니다.

## D6-02 추가

루트의 `../README_D6-02.md`를 먼저 참고하세요. React 입장 화면(`src/pages/JoinPage.tsx`), API 모듈(`src/lib/invite.ts`), 별도 서버 조회 함수(`../backend/supabase`)가 추가되었습니다.
