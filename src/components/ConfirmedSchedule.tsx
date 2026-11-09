import { useState } from 'react';
import { CalendarCheck2, CalendarPlus2, Clock3, MapPin, StickyNote } from 'lucide-react';
import { downloadCalendarFile } from '../lib/calendarExport';
import { formatDate, type Room } from '../data/mock';
import type { ScheduleAckInfo } from '../lib/scheduleAck';

type Props = {
  room: Room;
  memo: string;
  isOwner: boolean;
  cancelling: boolean;
  onCancel: () => void;
  onEdit: () => void;
  ack: ScheduleAckInfo | null;
  ackLoading: boolean;
  ackSaving: boolean;
  ackError: string;
  onAcknowledge: () => void;
};

// [확정 일정] 달력을 가리지 않고 우측 패널에 확정 날짜와 추가 정보를 표시합니다.
export function ConfirmedSchedule({
  room, memo, isOwner, cancelling, onCancel, onEdit,
  ack, ackLoading, ackSaving, ackError, onAcknowledge,
}: Props) {
  const [exportNotice, setExportNotice] = useState('');
  const onDownloadCalendar = () => {
    try {
      const allDay = downloadCalendarFile(room, memo);
      setExportNotice(allDay
        ? '캘린더 파일을 저장했어요. 시간이 없거나 인식되지 않아 종일 일정으로 등록됩니다.'
        : '캘린더 파일을 저장했어요. 종료 시각은 시작 1시간 뒤로 설정됩니다.');
    } catch (error) {
      setExportNotice(error instanceof Error ? error.message : '캘린더 파일을 만들지 못했어요.');
    }
  };
  const myAck = ack?.members.find((member) => member.memberId === ack.memberId)?.acknowledged ?? false;
  return (
    <section className="card confirmed-schedule-panel" aria-label="확정된 모임 일정">
      <span className="confirmed-panel-heading"><CalendarCheck2 size={19} /> 일정 확정</span>
      <h2>{room.confirmedDate ? formatDate(room.confirmedDate) : '확정된 날짜'}</h2>
      <p><Clock3 size={16} /> 시간: {room.timeText || '미정'}</p>
      <p><MapPin size={16} /> 장소: {room.placeText || '미정'}</p>
      <label className="confirmed-memo-label" htmlFor="confirmed-memo"><StickyNote size={16} /> 모임 메모</label>
      <div id="confirmed-memo" style={{ whiteSpace: "pre-wrap" }}>{memo}</div>
      {/* <textarea
        id="confirmed-memo"
        maxLength={500}
        rows={3}
        placeholder="준비물이나 만날 때 참고할 내용을 적어주세요."
        value={memo}
        readOnly
      /> */}
      <small className="muted">모임장이 저장한 메모를 모든 참여자가 볼 수 있어요.</small>
      {/* [D6-14] 확정 일정만 캘린더 파일로 내보냅니다. */}
      <div className="calendar-export">
        <button type="button" className="btn btn-secondary full" onClick={onDownloadCalendar}>
          <CalendarPlus2 size={17} /> 캘린더에 추가 (.ics)
        </button>
        <small className="muted">Google·Apple·Outlook 캘린더에 파일을 가져올 수 있어요. 변경 사항은 자동 동기화되지 않아요.</small>
        {exportNotice && <p className="calendar-export__notice" role="status">{exportNotice}</p>}
      </div>
      {room.backend === 'supabase' && (
        <div className="schedule-ack-panel">
          <div className="schedule-ack-panel__heading">
            <span>일정 확인 현황</span>
            <span>{ack ? `${ack.acknowledgedCount}/${ack.activeCount}명 확인` : '조회 중'}</span>
          </div>
          <p className="schedule-ack-panel__description muted">
            일정이 변경되면 이전 확인은 자동으로 무효화됩니다. 새 일정을 다시 확인해 주세요.
          </p>
          {ackLoading && !ack && <p className="muted small">확인 현황을 불러오는 중이에요.</p>}
          {ack && <div className="schedule-ack-panel__members">
            {ack.members.map((member) => (
              <span
                key={member.memberId}
                className={`schedule-ack-panel__member${member.acknowledged ? ' is-acknowledged' : ''}`}
              >
                {member.nickname} · {member.acknowledged ? '확인 완료' : '미확인'}
              </span>
            ))}
          </div>}
          {ackError && <p role="alert" className="schedule-ack-panel__error">{ackError}</p>}
          {ack && !myAck && (
            <button className="btn btn-primary full" onClick={onAcknowledge} disabled={ackSaving}>
              {ackSaving ? '확인 저장 중...' : '변경된 일정 확인했어요'}
            </button>
          )}
          {ack && myAck && <small className="muted">이 버전의 일정을 확인했어요.</small>}
        </div>
      )}
      {isOwner && (
        <div className="confirmed-actions">
          <button className="btn btn-primary full" disabled={cancelling} onClick={onEdit}>확정 일정 변경</button>
          <button className="btn btn-secondary full" disabled={cancelling} onClick={onCancel}>
            {cancelling ? '처리 중...' : '확정 해제 · 다시 조율'}
          </button>
        </div>
      )}
    </section>
  );
}
