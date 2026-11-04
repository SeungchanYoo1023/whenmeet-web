# 언제모여 UI v0.8

## 이번 변경

- **날짜 범위 완전 제거:** 방 생성 시 날짜 입력 없음. 방 생성 후 달력 모든 날짜 조회 및 투표 가능. `···` 메뉴에도 날짜 지정 기능 없음.
- **선택과 조회 분리 유지:** 달력 날짜를 클릭하면 상세 패널만 열림. 오른쪽/모바일 시트의 `해당 날짜 선택`/`선택 해제` 버튼을 눌러 투표.
- **Google 계정 연결 UI:** 공통 상단 네비게이션 최우측. 안내 모달만 열리고 OAuth 연동하지 않음.
- **초대 URL:** 방별 `/join/<고유 room id>` 링크 복사. `localStorage`를 통해 같은 브라우저의 새 탭에서도 방 식별. 이전 버전의 고정 `demo-invite` 복사 제거.
- **로고 글씨체:** 헤더 로고 글자에 `RomanticGumi` 외부 웹폰트 적용. 네트워크 차단 시 대체 폰트.

## 중요: 초대 링크 데모 제약

이 코드는 백엔드가 없는 UI 데모입니다. 모임 정보는 이 브라우저의 localStorage에만 저장되므로 **다른 브라우저/휴대폰에서 링크를 열면 방을 찾을 수 없습니다.** 실제 공유를 위해 Supabase 저장 API가 필요합니다. 링크가 다른 모임으로 잘못 열리게 하는 대신 유효하지 않음 메시지를 표시합니다. 데모에서 한 브라우저의 탭 간 공유만 가능합니다.

## 실행

```bash
npm install
npm run dev
```

## 주요 수정 파일

- `src/pages/RoomPage.tsx`: 달력·투표·공유 버튼
- `src/pages/CreatePage.tsx`: 범위 없는 모임 생성
- `src/components/CalendarGrid.tsx`: 모든 날짜 클릭 조회
- `src/components/DateDetail.tsx`: 투표 선택/해제
- `src/components/Layout.tsx`: 상단 메뉴/로고
- `src/styles/global.css`: RomanticGumi 및 상단 메뉴 정렬
- `src/context/RoomsContext.tsx`: 브라우저 저장

구현된 UI와 실제 서버 인증·데이터 영속성은 구분해 주세요.
