import type { Member } from '../data/mock';

// [참여자 색상] 같은 모임 안에서는 멤버 번호로 고정 색상을 부여합니다.
const PALETTE = ['#6D5EF4', '#ED6B91', '#1DAB9A', '#F1A33D', '#4188D8', '#9B65C9', '#D47542', '#2A9389'];

export function memberColor(member: Member): string {
  return PALETTE[(member.no - 1) % PALETTE.length];
}

// [범례] 달력의 색상과 실제 참여자 이름을 연결해 보여줍니다.
export function MemberLegend({ members }: { members: Member[] }) {
  return (
    <div className="member-legend" aria-label="참여자별 색상 안내">
      {members.map((member) => (
        <span className="member-legend-item" key={member.id}>
          <i style={{ backgroundColor: memberColor(member) }} aria-hidden="true" />
          <strong className="member-legend-name">{member.nickname}</strong>
          {member.responseState && (
            <span className={`member-response-badge ${member.responseState}`}>
              {member.responseState === 'submitted' ? '응답 완료' : member.responseState === 'draft' ? '선택 중' : '미응답'}
            </span>
          )}
        </span>
      ))}
    </div>
  );
}
