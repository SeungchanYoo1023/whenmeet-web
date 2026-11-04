import { CalendarCheck, CalendarDays, Crown, Users } from 'lucide-react';
import type { Room } from '../../data/mock';
import { useRooms } from '../../context/RoomsContext';

// [요약 통계] 표시는 실제 room 상태를 기반으로 계산합니다.
// 데모 데이터의 개인 응답 완료는 member.submitted로 판단합니다.
export default function DashboardStats({ rooms }: { rooms: Room[] }) {
  const { getMyMemberId } = useRooms();
  const owned = rooms.filter((room) => room.ownerId === getMyMemberId(room.id)).length;
  const selected = rooms.filter((room) => {
    const memberId = getMyMemberId(room.id);
    return memberId !== null && Object.values(room.available).some((ids) => ids.includes(memberId));
  }).length;
  const confirmed = rooms.filter((room) => room.status === 'confirmed').length;

  const items = [
    { label: '함께하는 모임', value: `${rooms.length}개`, icon: Users, tone: 'purple' },
    { label: '내가 만든 모임', value: `${owned}개`, icon: Crown, tone: 'amber' },
    { label: '내 날짜 선택', value: `${selected}개 완료`, icon: CalendarCheck, tone: 'mint' },
    { label: '확정된 일정', value: `${confirmed}개`, icon: CalendarDays, tone: 'rose' },
  ];

  return (
    <section className="dashboard-stats" aria-label="모임 현황 요약">
      {items.map(({ label, value, icon: Icon, tone }) => (
        <article className="dashboard-stat" key={label}>
          <span className={`dashboard-stat-icon ${tone}`}><Icon size={20} /></span>
          <div>
            <p>{label}</p>
            <strong>{value}</strong>
          </div>
        </article>
      ))}
    </section>
  );
}
