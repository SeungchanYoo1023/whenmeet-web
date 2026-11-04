import { Link } from 'react-router-dom';
import { ArrowRight, CalendarCheck2, Sparkles } from 'lucide-react';
import type { Room } from '../../data/mock';
import { useRooms } from '../../context/RoomsContext';
import { formatDate, getTopDates } from '../../data/mock';
import { memberColor } from '../MemberColors';

// [모임 카드] 참여 인원, 선택 인원, 참가자 색상, 추천 날짜를 표시합니다.
// 상태에 따라 태그와 추천 날짜 영역을 변경할 수 있습니다.
export default function DashboardRoomCard({ room, onManage }: {
  room: Room;
  onManage: (room: Room, action: 'leave' | 'delete') => void;
}) {
  const { getMyMemberId } = useRooms();
  const voters = room.members.filter((member) => member.submitted).length;
  const best = getTopDates(room)[0];
  const isOwner = room.ownerId === getMyMemberId(room.id);

  return (
    <article className="dashboard-room-card">
      <div className="dashboard-card-top">
        <div className="dashboard-badges">
          {isOwner && <span className="dashboard-badge owner">👑 내가 만든 모임</span>}
          <span className={`dashboard-badge ${room.status}`}>
            {room.status === 'collecting' ? '일정 조율 중' : room.status === 'confirmed' ? '일정 확정' : '일정 취소'}
          </span>
        </div>
        <span className="dashboard-member-count">{room.members.length}명 참여</span>
      </div>

      <h2>{room.name}</h2>
      <p className="dashboard-room-subtitle">{room.intro || "\u00a0"}</p>

      <div className="dashboard-participants">
        <div className="dashboard-participants-head">
          <strong>참여 현황 ({voters}/{room.members.length})</strong>
          <span>{voters}명 응답</span>
        </div>
        <div className="dashboard-avatars" aria-label="참여자 목록">
          {room.members.slice(0, 8).map((member) => (
            <span
              className="dashboard-avatar"
              key={member.id}
              title={`${member.nickname} · ${member.submitted ? '응답 완료' : '미응답'}`}
              style={{ backgroundColor: memberColor(member) }}
            >
              {member.nickname.slice(0, 1)}
            </span>
          ))}
          <span className="dashboard-people-names">
            {room.members.map((member) => member.nickname).join(', ')}
          </span>
        </div>
      </div>

      <div className="dashboard-best-date">
        {room.status === 'confirmed' && room.confirmedDate ? (
          <>
            <span><CalendarCheck2 size={16} /> 확정된 날짜: {formatDate(room.confirmedDate)}</span>
            <small>일정이 확정됐어요</small>
          </>
        ) : best && best.count > 0 ? (
          <>
            <span><Sparkles size={16} /> 가장 많이 선택한 날짜: {formatDate(best.date)}</span>
            <small>{best.count}명 가능</small>
          </>
        ) : (
          <>
            <span><CalendarCheck2 size={16} /> 아직 추천 날짜가 없어요</span>
            <small>참여자가 날짜를 선택하면 표시돼요</small>
          </>
        )}
      </div>

      <div className="dashboard-card-actions">
        <Link className="dashboard-room-open" to={`/rooms/${room.id}`}>
          모임 입장하기 <ArrowRight size={17} />
        </Link>
        <button
          type="button"
          className={`dashboard-manage-button ${isOwner ? 'danger' : ''}`}
          onClick={() => onManage(room, isOwner ? 'delete' : 'leave')}
        >
          {isOwner ? '모임 삭제' : '모임 나가기'}
        </button>
      </div>
    </article>
  );
}
