import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AlertTriangle, ArrowLeft, CheckCircle2 } from 'lucide-react';
import { useRooms } from '../context/RoomsContext';
import { saveSchedule, readSchedule } from '../lib/schedule';
import { dayKey, formatDate, getCounts, getTopDates } from '../data/mock';

// [확정 화면] 모임장만 확정 버튼을 볼 수 있으며 최종 권한은 서버에서 검사합니다.
export default function ConfirmPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { rooms, updateRoom, getMyMemberId, setMyMemberId } = useRooms();
  const room = rooms.find((item) => item.id === id);
  const [date, setDate] = useState(room?.confirmedDate ?? '');
  const [showDirectDate, setShowDirectDate] = useState(false);
  const [time, setTime] = useState(room?.timeText ?? '');
  const [place, setPlace] = useState(room?.placeText ?? '');
  const [memo, setMemo] = useState(room?.sharedMemo ?? '');
  const [serverOwner, setServerOwner] = useState<string | null>(null);
  const [serverMemberId, setServerMemberId] = useState<string | null>(null);
  const [verified, setVerified] = useState(false);
  useEffect(() => {
    if (!room?.sessionId || room.backend !== 'supabase') { setVerified(true); return; }
    void readSchedule(room.sessionId).then(data => {
      setServerOwner(data.ownerMemberId);
      setServerMemberId(data.memberId);
      // 서버가 인증한 본인의 참여자 ID를 이 브라우저에도 동기화합니다.
      setMyMemberId(room.id, data.memberId);
      setDate(data.confirmedDate ?? '');
      setTime(data.timeText);
      setPlace(data.placeText);
      setMemo(data.memo);
      updateRoom(room.id, old => ({ ...old, ownerId: data.ownerMemberId, status: data.status,
        confirmedDate: data.confirmedDate ?? undefined, timeText: data.timeText,
        placeText: data.placeText, sharedMemo: data.memo }));
      setVerified(true);
    }).catch(err => { setError(err instanceof Error ? err.message : '모임장 권한 확인에 실패했어요.'); setVerified(true); });
  // 모임 ID가 바뀌면 서버 소유자 정보를 다시 확인합니다.
  }, [id]);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  if (!room) return <div className="card not-found">모임을 찾을 수 없어요.</div>;
  // 비동기 저장 함수에서도 undefined가 아닌 모임으로 취급하도록 참조를 고정합니다.
  const currentRoom = room;
  if (!verified) return <div className="card not-found">모임장 권한을 확인 중이에요...</div>;
  // Supabase 모임에서는 로컬 캐시가 아니라 서버에서 인증한 두 ID만 비교합니다.
  if (room.backend === 'supabase' && error && !serverMemberId) {
    return <div className="card not-found"><h2>권한 확인에 실패했어요.</h2><p>{error}</p><Link to={`/rooms/${room.id}`}>돌아가기</Link></div>;
  }
  const isOwner = room.backend === 'supabase'
    ? Boolean(serverMemberId && serverOwner && serverMemberId === serverOwner)
    : room.ownerId === getMyMemberId(room.id);
  if (!isOwner) {
    return <div className="card not-found"><h2>모임장만 접근할 수 있어요.</h2><Link to={`/rooms/${room.id}`}>돌아가기</Link></div>;
  }
  if (room.status !== 'collecting' && room.status !== 'confirmed') {
    return <div className="card not-found"><h2>이미 확정되거나 종료된 회차예요.</h2><Link to={`/rooms/${room.id}`}>모임으로 돌아가기</Link></div>;
  }

  const counts = getCounts(room);
  const unfinished = room.members.filter((member) => !member.submitted).length;
  const isServer = room.backend === 'supabase';
  const count = counts[date] ?? 0;
  const unavailableCount = room.unavailable?.[date]?.length ?? 0;

  function prepare(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!date || busy) return;
    if (date < dayKey(new Date())) { setError('지난 날짜는 확정할 수 없어요.'); return; }
    setConfirmOpen(true);
  }

  async function saveConfirmation() {
    if (!date || busy) return;
    if (date < dayKey(new Date())) { setError('지난 날짜는 확정할 수 없어요.'); return; }
    setBusy(true);
    setError('');
    try {
      // [DB 확정] 서버가 확정 상태 변경과 스냅샷 저장을 하나의 트랜잭션으로 수행합니다.
      if (isServer) {
        if (!currentRoom.sessionId) throw new Error('일정 회차 ID가 없어요.');
        await saveSchedule({ sessionId: currentRoom.sessionId, date, timeText: time, placeText: place, memo });
      }
      updateRoom(currentRoom.id, (previous) => ({
        ...previous,
        status: 'confirmed',
        confirmedDate: date,
        timeText: time,
        placeText: place,
        sharedMemo: memo,
      }));
      navigate(`/rooms/${currentRoom.id}`);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : '확정에 실패했어요.');
      setConfirmOpen(false);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="form-wrap confirm-page">
      <Link className="back-link" to={`/rooms/${room.id}`}><ArrowLeft size={17} /> 모임으로 돌아가기</Link>
      <span className="eyebrow">HOST ONLY</span>
      <h1>{room.status === 'confirmed' ? '확정 일정 수정하기' : '모임 날짜 확정하기'}</h1>
      <p className="muted">TOP 3 외의 날짜도 직접 골라 확정할 수 있어요.</p>

      <form className="card form-card" onSubmit={prepare}>
        <h2>추천 날짜 TOP 3</h2>
        <div className="top-list">
          {getTopDates(room).filter((item) => item.date >= dayKey(new Date())).map((item, index) => (
            <button
              type="button"
              key={item.date}
              className={`top-item ${date === item.date ? 'picked' : ''}`}
              onClick={() => setDate(item.date)}
            >
              <span className="rank">{index + 1}</span>
              <span className="top-content">
                <strong>{formatDate(item.date)}</strong>
                <small>{item.count}/{room.members.length}명 가능</small>
              </span>
            </button>
          ))}
        </div>
        {/* [직접 날짜 선택] TOP 3 선택이 기본이며 달력 입력은 요청 시에만 노출합니다. */}
        <button
          className="btn btn-secondary full"
          type="button"
          onClick={() => setShowDirectDate((previous) => !previous)}
        >
          {showDirectDate ? '직접 날짜 선택 닫기' : '직접 날짜 선택하기'}
        </button>
        {showDirectDate && (
          <label>직접 확정 날짜 선택
            <input
              type="date"
              min={dayKey(new Date())}
              value={date}
              onChange={(event) => setDate(event.target.value)}
            />
          </label>
        )}
        {date && <p className="selected-confirm-date">선택된 확정 날짜: <strong>{formatDate(date)}</strong></p>}
        {!isServer && unfinished > 0 && (
          <div className="notice warn"><AlertTriangle size={18} />{unfinished}명이 아직 응답하지 않았어요.</div>
        )}
        {isServer && (
          <div className="notice warn"><AlertTriangle size={18} />확정 전에 참여자별 응답 완료 여부를 확인해 주세요.</div>
        )}
        {date && unavailableCount > 0 && (
          <div className="notice warn"><AlertTriangle size={18} />이 날짜에 불가능하다고 응답한 사람이 {unavailableCount}명 있어요. 확정 전에 확인해 주세요.</div>
        )}
        {date && count === 0 && (
          <div className="notice warn"><AlertTriangle size={18} />선택한 사람이 0명인 날짜예요.</div>
        )}
        <div className="form-cols">
          <label>시간 (선택)
            <input maxLength={150} placeholder="예: 오후 2시" value={time} onChange={(event) => setTime(event.target.value)} />
          </label>
          <label>장소 (선택)
            <input maxLength={150} placeholder="예: 스터디룸 3층" value={place} onChange={(event) => setPlace(event.target.value)} />
          </label>
        </div>
        <label>공유 메모 (최대 500자)
          <textarea maxLength={500} rows={3} placeholder="준비물, 집합 장소 안내 등" value={memo} onChange={event => setMemo(event.target.value)} 
            style={{resize: "none",height: "170px"}}/>
        </label>
        {error && <p className="error" role="alert">{error}</p>}
        <button className="btn btn-primary full" type="submit" disabled={busy || !date || date < dayKey(new Date())}>{room.status === 'confirmed' ? '확정 일정 변경 저장' : '선택한 날짜로 최종 확정하기'}</button>
      </form>

      {confirmOpen && (
        <div className="modal-backdrop" onMouseDown={() => !busy && setConfirmOpen(false)}>
          <div className="modal" role="alertdialog" aria-modal="true" aria-labelledby="confirm-title" onMouseDown={(event) => event.stopPropagation()}>
            <CheckCircle2 color="#6559dd" size={30} />
            <h2 id="confirm-title">이 날짜로 확정할까요?</h2>
            <p><strong>{formatDate(date)}</strong> · {count}/{room.members.length}명 가능</p>
            {count === 0 && <p className="error">0명 선호한 날짜로 확정해요. 다시 확인해 주세요.</p>}
            {unavailableCount > 0 && <p className="error">불가능 응답 {unavailableCount}명이 있어요. 그래도 확정할까요?</p>}
            <div className="modal-actions">
              <button className="btn btn-secondary" disabled={busy} onClick={() => setConfirmOpen(false)}>돌아가기</button>
              <button className="btn btn-primary" disabled={busy} onClick={() => void saveConfirmation()}>
                {busy ? '서버 저장 중...' : count === 0 ? '0명 날짜 확정 승인' : '확정하기'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
