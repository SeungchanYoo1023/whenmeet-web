import { useState } from 'react';
import { MoreHorizontal, UserRoundPen, Users, Settings, ShieldCheck, UserMinus, LogOut, Bell, X, Crown, RefreshCw, LockKeyhole } from 'lucide-react';
import { useRooms } from '../context/RoomsContext';
import type { Room } from '../data/mock';

type Panel = 'nickname' | 'members' | 'settings' | 'notifications' | 'privacy' | 'recovery' | 'leave' | 'transfer' | 'remove' | 'round';
type Props = { room: Room; myMemberId: string | null; isOwner: boolean };

// [방 메뉴] 일반 회원/모임장의 메뉴를 분리하고 S2 기능의 UI도 미리 구성합니다.
export function RoomMenu({ room, myMemberId, isOwner }: Props) {
  const { updateRoom } = useRooms();
  const [open, setOpen] = useState(false);
  const [panel, setPanel] = useState<Panel | null>(null);
  const me = room.members.find((member) => member.id === myMemberId);
  const [nickname, setNickname] = useState('');
  const [roomName, setRoomName] = useState('');
  const [roomIntro, setRoomIntro] = useState('');
  const [feedback, setFeedback] = useState('');

  const enter = (target: Panel) => {
    setPanel(target);
    setOpen(false);
    setFeedback('');
    setNickname(me?.nickname ?? '');
    setRoomName(room.name);
    setRoomIntro(room.intro);
  };

  // [닉네임 변경] 데모에서는 내 참여자 이름만 갱신합니다.
  const saveNickname = () => {
    if (!myMemberId || !nickname.trim()) return;
    updateRoom(room.id, (current) => ({
      ...current,
      members: current.members.map((member) =>
        member.id === myMemberId ? { ...member, nickname: nickname.trim() } : member
      ),
    }));
    setFeedback('내 닉네임을 변경했어요. (브라우저 데모 저장)');
  };

  // [방 설정] 모임장만 이름과 소개를 수정하는 데모 기능입니다.
  const saveSettings = () => {
    if (!isOwner || !roomName.trim()) return;
    updateRoom(room.id, (current) => ({ ...current, name: roomName.trim(), intro: roomIntro.trim() }));
    setFeedback('방 설정을 저장했어요. (브라우저 데모 저장)');
  };

  const label: Record<Panel, string> = {
    nickname: '내 이름 변경',
    members: '모임원 관리',
    settings: '방 설정 관리',
    notifications: '알림 설정',
    privacy: '개인정보 및 공개 설정',
    recovery: '코드 관리',
    leave: '모임 나가기',
    transfer: '모임장 위임',
    remove: '모임원 내보내기',
    round: '새 일정 회차 만들기',
  };

  return (
    <div className="room-menu">
      <button type="button" className="icon-button" aria-label="모임 메뉴" aria-expanded={open} onClick={() => setOpen((old) => !old)}>
        <MoreHorizontal />
      </button>

      {open && (
        <div className="menu-pop room-menu-expanded">
          <p className="menu-group-title">내 계정</p>
          <button onClick={() => enter('nickname')}><UserRoundPen size={17} /> 이름 변경</button>
          <button onClick={() => enter('notifications')}><Bell size={17} /> 알림 설정 <small>준비 중</small></button>
          <button onClick={() => enter('privacy')}><LockKeyhole size={17} /> 개인정보·공개 설정 <small>준비 중</small></button>
          <button onClick={() => enter('leave')}><LogOut size={17} /> 모임 나가기 <small>준비 중</small></button>

          {isOwner && (
            <>
              <p className="menu-group-title">모임장 관리</p>
              <button onClick={() => enter('members')}><Users size={17} /> 모임원 관리</button>
              <button onClick={() => enter('settings')}><Settings size={17} /> 방 설정 관리</button>
              <button onClick={() => enter('round')}><RefreshCw size={17} /> 새 일정 회차 <small>준비 중</small></button>
              <button onClick={() => enter('transfer')}><Crown size={17} /> 모임장 위임 <small>준비 중</small></button>
            </>
          )}
        </div>
      )}

      {panel && (
        <div className="modal-backdrop" onMouseDown={() => setPanel(null)}>
          <section className="modal room-settings-modal" role="dialog" aria-modal="true" aria-label={label[panel]} onMouseDown={(event) => event.stopPropagation()}>
            <div className="row space-between">
              <h2>{label[panel]}</h2>
              <button className="icon-button" aria-label="닫기" onClick={() => setPanel(null)}><X /></button>
            </div>

            {panel === 'nickname' && (
              <div className="settings-fields">
                <label>내 닉네임
                  <input id='nicknameInput' maxLength={20} value={nickname} onChange={(event) => setNickname(event.target.value)} />
                </label>
                <button className="btn btn-primary full" onClick={saveNickname} disabled={!me || !nickname.trim()}>이름 변경 저장</button>
              </div>
            )}

            {panel === 'settings' && isOwner && (
              <div className="settings-fields">
                <label>모임 이름
                  <input maxLength={60} value={roomName} onChange={(event) => setRoomName(event.target.value)} />
                </label>
                <label>모임 소개
                  <textarea rows={3} maxLength={200} value={roomIntro} onChange={(event) => setRoomIntro(event.target.value)} />
                </label>
                <button className="btn btn-primary full" onClick={saveSettings} disabled={!roomName.trim()}>방 설정 저장</button>
                <button className="btn btn-secondary full" onClick={() => enter('recovery')}>초대·접근 권한 설정 (준비 중)</button>
              </div>
            )}

            {panel === 'members' && isOwner && (
              <div className="settings-fields">
                <p className="muted small">참여자 {room.members.length}명 · 관리 기능은 향후 API 연결 예정</p>
                {room.members.map((member) => (
                  <div className="member-management-row" key={member.id}>
                    <span>{member.nickname} {member.id === room.ownerId ? '👑' : ''}</span>
                    <div className="row gap-8">
                      <button className="btn btn-secondary" onClick={() => enter('remove')}><UserMinus size={15} /> 내보내기</button>
                      <button className="btn btn-secondary" onClick={() => enter('recovery')}><ShieldCheck size={15} /> 복구 지원</button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {!['nickname', 'settings', 'members'].includes(panel) && (
              <div className="info-block">
                <ShieldCheck size={20} />
                <p><strong>{label[panel]}</strong> 화면은 미리 준비했어요. 실제 데이터 변경·복구·탈퇴·위임은 서버 권한 검증을 구현한 뒤 활성화됩니다.</p>
              </div>
            )}
            {feedback && <p className="notice" role="status">{feedback}</p>}
            <button className="btn btn-secondary full" onClick={() => setPanel(null)}>닫기</button>
          </section>
        </div>
      )}
    </div>
  );
}
