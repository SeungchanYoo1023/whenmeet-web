import { X, Users, CheckCircle2, Ban, RotateCcw } from 'lucide-react';
import { dayKey, formatDate, type Room } from '../data/mock';
import { memberColor } from './MemberColors';

type Props = {
  room: Room;
  myMemberId: string | null;
  date: string | null;
  mobile?: boolean;
  onClose?: () => void;
  onPreference?: (date: string, action: 'preferred' | 'unavailable' | 'clear') => void;
};

// [날짜 상세] 날짜 조회와 선택 액션을 분리합니다.
// PC는 오른쪽 패널, 모바일은 하단 시트에서 동일한 컴포넌트를 사용합니다.
export function DateDetail({ room, myMemberId, date, mobile = false, onClose, onPreference }: Props) {
  if (!date) {
    return (
      <div className="empty-detail">
        <Users size={28} />
        <strong>날짜를 눌러 확인해 주세요</strong>
        <p>누가 가능한지 확인한 뒤 오른쪽에서 선택할 수 있어요.</p>
      </div>
    );
  }

  const ids = room.available[date] || [];
  const unavailableIds = room.unavailable?.[date] ?? [];
  const mine = myMemberId !== null && ids.includes(myMemberId);
  const mineUnavailable = myMemberId !== null && unavailableIds.includes(myMemberId);
  const unansweredCount = Math.max(0, room.members.length - ids.length - unavailableIds.length);
  const past = date < dayKey(new Date());
  const editable = room.status === 'collecting' && !past;

  return (
    <div className={mobile ? 'sheet-content' : 'detail-content'}>
      <div className="detail-title">
        <div>
          <span className="eyebrow">날짜별 선택 현황</span>
          <h3>{formatDate(date)}</h3>
        </div>
        {onClose && (
          <button className="icon-button" onClick={onClose} aria-label="닫기">
            <X size={20} />
          </button>
        )}
      </div>

      <div className="detail-number">
        <strong>{ids.length}<small> / {room.members.length}명</small></strong>
        <span>이 날짜를 선택했어요</span>
      </div>

      <div className="preference-stats" aria-label="날짜별 응답 현황">
        <span><strong>{ids.length}명</strong> 선호</span>
        <span><strong>{unavailableIds.length}명</strong> 불가</span>
        <span><strong>{unansweredCount}명</strong> 미응답</span>
      </div>

      {mobile ? (
        <details className="mobile-member-details">
          <summary>참여자별 응답 보기</summary>
      <h4>선호하는 참여자</h4>
      <div className="member-chips">
        {room.members.filter((member) => ids.includes(member.id)).map((member) => (
          <span className="member-chip colored" key={member.id}>
            <i className="member-dot" style={{ backgroundColor: memberColor(member) }} />
            {member.nickname}
            {member.id === myMemberId && ' (나)'}
          </span>
        ))}
        {ids.length === 0 && <p className="muted small">아직 선호한다고 선택한 사람이 없어요.</p>}
      </div>

      <h4>불가능한 참여자</h4>
      <div className="member-chips">
        {room.members.filter((member) => unavailableIds.includes(member.id)).map((member) => (
          <span className="member-chip unavailable" key={member.id}>{member.nickname}{member.id === myMemberId ? ' (나)' : ''}</span>
        ))}
        {unavailableIds.length === 0 && <p className="muted small">불가 응답이 없어요.</p>}
      </div>

      <h4>미응답 참여자</h4>
      <div className="member-chips">
        {room.members.filter((member) => !ids.includes(member.id) && !unavailableIds.includes(member.id)).map((member) => (
          <span className="member-chip neutral detail-unselected-name" key={member.id}>
            {member.nickname}
          </span>
        ))}
      </div>

      <p className="muted detail-note">미응답은 선호나 불가 중 아직 결정하지 않은 상태예요.</p>
        </details>
      ) : (
        <>
      <h4>선호하는 참여자</h4>
      <div className="member-chips">
        {room.members.filter((member) => ids.includes(member.id)).map((member) => (
          <span className="member-chip colored" key={member.id}>
            <i className="member-dot" style={{ backgroundColor: memberColor(member) }} />
            {member.nickname}
            {member.id === myMemberId && ' (나)'}
          </span>
        ))}
        {ids.length === 0 && <p className="muted small">아직 선호한다고 선택한 사람이 없어요.</p>}
      </div>

      <h4>불가능한 참여자</h4>
      <div className="member-chips">
        {room.members.filter((member) => unavailableIds.includes(member.id)).map((member) => (
          <span className="member-chip unavailable" key={member.id}>{member.nickname}{member.id === myMemberId ? ' (나)' : ''}</span>
        ))}
        {unavailableIds.length === 0 && <p className="muted small">불가 응답이 없어요.</p>}
      </div>

      <h4>미응답 참여자</h4>
      <div className="member-chips">
        {room.members.filter((member) => !ids.includes(member.id) && !unavailableIds.includes(member.id)).map((member) => (
          <span className="member-chip neutral detail-unselected-name" key={member.id}>
            {member.nickname}
          </span>
        ))}
      </div>

      <p className="muted detail-note">미응답은 선호나 불가 중 아직 결정하지 않은 상태예요.</p>
        </>
      )}

      {past && <p className="muted small">지난 날짜는 선택하거나 변경할 수 없어요.</p>}

      {/* [D6-12] 달력 클릭은 조회만, 날짜 응답은 여기서만 변경합니다. */}
      {editable && onPreference && (
        <div className="preference-actions">
          <div className="preference-main-actions">
            <button id='selectPosit' className={`btn ${mine ? 'preference-preferred-active' : 'btn-secondary'}`}
              type="button" aria-pressed={mine}
              onClick={() => onPreference(date, 'preferred')}>
              <CheckCircle2 size={17} /> 선호해요
            </button>
            <button id='selectNegati' className={`btn ${mineUnavailable ? 'preference-unavailable-active' : 'btn-secondary'}`}
              type="button" aria-pressed={mineUnavailable}
              onClick={() => onPreference(date, 'unavailable')}>
              <Ban size={17} /> 불가능해요
            </button>
          </div>
          {(mine || mineUnavailable) && (
            <button className="btn btn-secondary full preference-clear" type="button"
              onClick={() => onPreference(date, 'clear')}>
              <RotateCcw size={16} /> 선택 취소
            </button>
          )}
        </div>
      )}
    </div>
  );
}
