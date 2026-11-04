import { useRooms } from '../context/RoomsContext';
import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { readMyRooms } from '../lib/myRooms';
import { manageRoom } from '../lib/manageRoom';
import type { Room } from '../data/mock';
import DashboardHeader from '../components/dashboard/DashboardHeader';
import DashboardStats from '../components/dashboard/DashboardStats';
import DashboardRoomCard from '../components/dashboard/DashboardRoomCard';
import CreateRoomTile from '../components/dashboard/CreateRoomTile';

// [내 모임 대시보드] 샘플 모임 없이 실제로 생성/참여한 방만 표시합니다.
export default function RoomsPage() {
  const { rooms, replaceRoomsFromServer } = useRooms();
  const [searchParams] = useSearchParams();
  const [loading,setLoading]=useState(true);
  const [error,setError]=useState('');
  const [refreshIndex,setRefreshIndex]=useState(0);
  const [target, setTarget] = useState<{room:Room;action:'leave'|'delete'} | null>(null);
  const [confirmName, setConfirmName] = useState('');
  const [managing, setManaging] = useState(false);
  const [manageError, setManageError] = useState('');
  useEffect(()=>{
    let active=true;
    setLoading(true);
    readMyRooms().then(result=>{
      if(!active)return;
      replaceRoomsFromServer(result.rooms,result.identities);
      setError('');
    }).catch((reason:unknown)=>{
      if(active)setError(reason instanceof Error?reason.message:'모임 목록을 불러오지 못했어요.');
    }).finally(()=>{if(active)setLoading(false);});
    return ()=>{active=false;};
  },[refreshIndex]);

  function openManage(room: Room, action: 'leave' | 'delete') {
    setTarget({room, action});
    setConfirmName('');
    setManageError('');
  }

  async function performManage() {
    if (!target || managing) return;
    if (target.action === 'delete' && confirmName !== target.room.name) return;
    setManaging(true);
    setManageError('');
    try {
      await manageRoom(target.room.id, target.action);
      // 완료 후 서버의 진짜 목록을 다시 읽어 로컬 캐시와 권한 상태를 통일합니다.
      const result = await readMyRooms();
      replaceRoomsFromServer(result.rooms, result.identities);
      setTarget(null);
    } catch (reason) {
      setManageError(reason instanceof Error ? reason.message : '모임 관리에 실패했어요.');
    } finally {
      setManaging(false);
    }
  }

  return (
    <div className="dashboard-page">
      <DashboardHeader />
      {searchParams.get('notice') === 'room-removed' && (
        <div className="dashboard-load-notice" role="status">이 모임은 삭제되었거나 현재 계정의 참여 권한이 없어요.</div>
      )}
      {error && <div className="dashboard-load-notice" role="alert">{error} <button type="button" className="btn btn-secondary" onClick={()=>setRefreshIndex(i=>i+1)}>다시 시도</button></div>}
      {loading && <p className="dashboard-load-notice" role="status">내 모임을 서버에서 불러오는 중...</p>}
      {!loading && !error && <DashboardStats rooms={rooms} />}

      <section aria-labelledby="my-rooms-heading">
        <div className="dashboard-section-head">
          <div>
            <h2 id="my-rooms-heading">내 활동 모임</h2>
            <p>내가 참여하고 있는 모임들이에요.</p>
          </div>
        </div>

        {/* [모임 목록] 서버의 기존 10개 제한에 도달하면 생성 카드를 숨깁니다. */}
        <div className="dashboard-room-grid">
          {!loading && !error && rooms.map((room) => (
            <DashboardRoomCard room={room} key={room.id} onManage={openManage} />
          ))}

          {!loading && !error && rooms.length < 10 && <CreateRoomTile />}
        </div>
      </section>

      {target && (
        <div className="dashboard-management-backdrop" role="presentation">
          <section className="dashboard-management-modal" role="dialog" aria-modal="true" aria-labelledby="manage-title">
            <h2 id="manage-title">{target.action === 'delete' ? '모임을 완전히 삭제할까요?' : '모임에서 나갈까요?'}</h2>
            <p><strong>{target.room.name}</strong></p>
            {target.action === 'delete' ? (
              <>
                <p>참여자, 투표, 일정, 초대 링크, 복구 코드가 모두 삭제돼요. 되돌릴 수 없어요.</p>
                <label htmlFor="delete-room-name">확인을 위해 모임 이름을 그대로 입력해 주세요.</label>
                <input id="delete-room-name" value={confirmName} onChange={event => setConfirmName(event.target.value)} autoComplete="off" />
              </>
            ) : (
              <p>본인의 투표와 참여 권한이 제거되며, 연결된 다른 기기에서도 이 모임에 접근할 수 없게 돼요.</p>
            )}
            {manageError && <p role="alert" className="error">{manageError}</p>}
            <div className="dashboard-management-actions">
              <button type="button" className="btn btn-secondary" disabled={managing} onClick={() => setTarget(null)}>취소</button>
              <button type="button" className="btn btn-primary" disabled={managing || (target.action === 'delete' && confirmName !== target.room.name)} onClick={() => { void performManage(); }}>
                {managing ? '처리 중...' : target.action === 'delete' ? '완전히 삭제' : '모임 나가기'}
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
