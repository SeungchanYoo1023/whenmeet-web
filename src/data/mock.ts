// [모임 데이터 타입] 화면 공통 타입 및 날짜 집계 유틸리티만 정의합니다.
export type RoomStatus = 'collecting' | 'confirmed' | 'cancelled';
export type Member = {id:string;nickname:string;no:number;submitted:boolean;responseState?:'submitted'|'draft'|'unanswered';submittedAt?:string|null;editedAt?:string|null};
export type Room = {id:string;name:string;intro:string;title:string;status:RoomStatus;members:Member[];available:Record<string,string[]>;unavailable?:Record<string,string[]>;ownerId:string;confirmedDate?:string;timeText?:string;placeText?:string;sharedMemo?:string;backend?:'supabase';sessionId?:string|null};
export const dayKey=(date:Date)=>[date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-');
export const formatDate=(key:string)=>{const [y,m,d]=key.split('-').map(Number);return `${y}년 ${m}월 ${d}일`;};
// [집계] 특정 날짜 범위가 아닌, 실제로 투표한 모든 날짜를 집계합니다.
export const getCounts = (room: Room): Record<string, number> =>
  Object.fromEntries(
    Object.entries(room.available).map(([date, ids]) => [date, ids.length])
  );

// [TOP 3] 날짜 무제한 투표이므로 투표가 있는 날짜에서만 추천합니다.
export const getTopDates = (room: Room) =>
  Object.entries(getCounts(room))
    .filter(([, count]) => count > 0)
    .sort(([dateA, countA], [dateB, countB]) =>
      ((room.unavailable?.[dateA]?.length ?? 0) - (room.unavailable?.[dateB]?.length ?? 0)) ||
      countB - countA || dateA.localeCompare(dateB))
    .slice(0, 3)
    .map(([date, count]) => ({ date, count }));


