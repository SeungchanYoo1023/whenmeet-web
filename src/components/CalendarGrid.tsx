import { useMemo } from 'react';
import { dayKey, getCounts, type Room } from '../data/mock';
import { memberColor } from './MemberColors';

type Props = {
  room: Room;
  month: Date;
  selected: string | null;
  onSelect: (date: string) => void;
  myMemberId?: string | null;
};

// [달력] 날짜 클릭은 상세 조회만 합니다. 실제 투표는 DateDetail 버튼에서 처리합니다.
export function CalendarGrid({ room, month, selected, onSelect, myMemberId }: Props) {
  const counts = getCounts(room);
  const maxCount = Math.max(0, ...Object.values(counts));

  const days = useMemo(() => {
    const first = new Date(month.getFullYear(), month.getMonth(), 1);
    const total = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
    return [
      ...Array<null>(first.getDay()).fill(null),
      ...Array.from({ length: total }, (_, index) =>
        dayKey(new Date(month.getFullYear(), month.getMonth(), index + 1))
      ),
    ];
  }, [month]);

  return (
    <div className="calendar-grid" role="grid" aria-label="날짜별 참여자 선택 현황">
      {['일', '월', '화', '수', '목', '금', '토'].map((weekday) => (
        <div key={weekday} className="weekday" role="columnheader">
          {weekday}
        </div>
      ))}

      {days.map((date, index) => {
        if (!date) {
          return <div key={`empty-${index}`} className="calendar-empty" />;
        }

        const isPast = date < dayKey(new Date());
        const isConfirmed = room.status === 'confirmed' && room.confirmedDate === date;
        const ids = room.available[date] || [];
        const count = counts[date] || 0;
        const best = maxCount > 0 && count === maxCount;
        const unavailableCount = room.unavailable?.[date]?.length ?? 0;
        const hasVotes = count > 0 || unavailableCount > 0;
        const isMine = !!myMemberId && ids.includes(myMemberId);
        const isMineUnavailable = !!myMemberId && (room.unavailable?.[date] ?? []).includes(myMemberId);

        return (
          <button
            key={date}
            type="button"
            onClick={() => onSelect(date)}
            disabled={isPast}
            title={isPast ? '지난 날짜는 선택할 수 없어요' : isConfirmed ? '확정된 날짜' : undefined}
            className={[
              'day-cell',
              'in-range',
              selected === date ? 'is-selected' : '',
              best ? 'is-best' : '',
              hasVotes ? 'has-votes' : '',
              isPast ? 'is-past' : '',
              isConfirmed ? 'is-confirmed' : '',
              isMine ? 'is-mine' : '',
              isMineUnavailable ? 'is-mine-unavailable' : '',
              unavailableCount > 0 ? 'has-unavailable' : '',
            ].join(' ')}
            aria-label={`${date}, ${count}명 선호, ${unavailableCount}명 불가. 클릭하여 상세 조회`}
            aria-pressed={selected === date}
          >
            <span className="day-number">{Number(date.slice(-2))}</span>
            {isConfirmed ? <span className="day-status-tag">확정</span> : isMine ? <span className="day-status-tag mine">✓ 내 일정</span>
              : isMineUnavailable && <span className="day-status-tag unavailable">✕ 내 불가</span>}
            {best && !isConfirmed && <span className="day-best-label">★ 최다</span>}

            {/* [색상 표시] 해당 날짜를 선택한 참여자를 번호순 색상 점으로 표시 */}
            <div className="day-voters" aria-hidden="true">
                {room.members
                  .filter((member) => ids.includes(member.id))
                  .map((member) => (
                    <i
                      key={member.id}
                      className="member-dot"
                      style={{ backgroundColor: memberColor(member) }}
                    />
                  ))}
              </div>
            <div className="day-result">
              <span className="day-count">
                {count > 0 || unavailableCount > 0 ? `${count}명 선호` : '응답 없음'}
              </span>
              {unavailableCount > 0 && (
                <span className="day-unavailable-pill">{unavailableCount}명 불가</span>
              )}
            </div>

          </button>
        );
      })}
    </div>
  );
}
