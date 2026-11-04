
import type { Room } from '../data/mock';
import { ensureAnonymousSession } from './createRoom';
import { getSupabase } from './supabase';

type ServerMember = {memberId:string;nickname:string;displayNumber:number};
type ServerRoom = {
  roomId:string;name:string;intro:string|null;memberId:string;ownerMemberId:string;
  sessionId:string|null;status:Room['status'];confirmedDate:string|null;
  timeText:string|null;placeText:string|null;sharedMemo:string|null;
  members:ServerMember[];days:Array<{date:string;memberIds:string[]}>;
};
// [서버 기준] 대시보드에는 브라우저 캐시가 아닌 현재 계정에 연결된 방만 노출합니다.
export async function readMyRooms():Promise<{rooms:Room[];identities:Record<string,string>}> {
  await ensureAnonymousSession();
  const {data,error}=await getSupabase().functions.invoke('my-rooms',{body:{}});
  if(error){
    let code='MY_ROOMS_FAILED';
    if(error.context instanceof Response){try{code=((await error.context.json()) as {error?:string}).error??code;}catch{/* 무시 */}}
    throw new Error(`내 모임 목록 조회 실패 (${code})`);
  }
  const items=(data as {rooms?:ServerRoom[]}|null)?.rooms;
  if(!Array.isArray(items))throw new Error('내 모임 서버 응답이 올바르지 않아요.');
  const identities:Record<string,string>={};
  const rooms:Room[]=items.map(item=>{
    identities[item.roomId]=item.memberId;
    const available:Record<string,string[]>={};
    for(const day of item.days??[])available[day.date]=day.memberIds;
    return {id:item.roomId,name:item.name,intro:item.intro??'',title:item.name,
      status:item.status,members:(item.members??[]).map(m=>({id:m.memberId,nickname:m.nickname,no:m.displayNumber,submitted:false})),
      available,ownerId:item.ownerMemberId,confirmedDate:item.confirmedDate??undefined,
      timeText:item.timeText??undefined,placeText:item.placeText??undefined,
      sharedMemo:item.sharedMemo??undefined,sessionId:item.sessionId,backend:'supabase'};
  });
  return {rooms,identities};
}
