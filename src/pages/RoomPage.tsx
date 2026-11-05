import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Share2, Users, X, Info, RotateCcw, RefreshCw } from 'lucide-react';
import { useRooms } from '../context/RoomsContext';
import { CalendarGrid } from '../components/CalendarGrid';
import { DateDetail } from '../components/DateDetail';
import { MemberLegend } from '../components/MemberColors';
import { TopDates } from '../components/TopDates';
import { RoomMenu } from '../components/RoomMenu';
import { dayKey } from '../data/mock';
import { RecoveryCodeButton } from '../components/RecoveryCodeButton';
import { getRoomInviteToken } from '../lib/roomCredentials';
import { readAvailability, fromAvailability } from '../lib/availability';
import { datePreference, unavailableByDate, type PreferenceAction } from '../lib/datePreference';
import { readSchedule, reopenSchedule } from '../lib/schedule';
import { readScheduleAck, acknowledgeSchedule, type ScheduleAckInfo } from '../lib/scheduleAck';
import { readMyRooms } from '../lib/myRooms';
import { responseStatus } from '../lib/responseStatus';
import { ConfirmedSchedule } from '../components/ConfirmedSchedule';

// [모임 메인] 달력 클릭은 상세 조회만, 날짜 선택은 상세 패널에서만 수행합니다.
export default function RoomPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { rooms, updateRoom, getMyMemberId, replaceRoomsFromServer } = useRooms();
  const room = rooms.find((item) => item.id === id);

  // [화면 상태] 선택 날짜·현재 달·모바일 상세 시트
  const [chosen, setChosen] = useState<string | null>(null);
  const [month, setMonth] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  const [showSheet, setShowSheet] = useState(false);
  const [notice, setNotice] = useState('');
  const [copied, setCopied] = useState(false);

  // [초대 링크] 복사 성공 안내는 3초 후 자동으로 숨깁니다.
  useEffect(() => {
    if (!copied) return;
    const timeoutId = window.setTimeout(() => setCopied(false), 3000);
    return () => window.clearTimeout(timeoutId);
  }, [copied]);
  const [loadingVotes, setLoadingVotes] = useState(false);
  const [savingVote, setSavingVote] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [savingResponse, setSavingResponse] = useState(false);
  const [responseLoaded, setResponseLoaded] = useState(false);
  const [scheduleAck, setScheduleAck] = useState<ScheduleAckInfo | null>(null);
  const [scheduleAckLoading, setScheduleAckLoading] = useState(false);
  const [scheduleAckSaving, setScheduleAckSaving] = useState(false);
  const [scheduleAckError, setScheduleAckError] = useState('');
  // [공유 메모] 실제 모임은 서버 데이터에서 불러옵니다.
  const [memo, setMemo] = useState('');
  // [방 삭제 감지] 브라우저 캐시는 권한의 근거가 아닙니다.
  // 서버가 반환한 현재 참여 방 목록에 없다면 더 이상 해당 모임을 보여주지 않습니다.
  const [membershipCheck, setMembershipCheck] = useState<'checking' | 'ok' | 'error'>('checking');
  const verifyMembership = useCallback(async () => {
    const current = rooms.find((item) => item.id === id);
    if (!current || current.backend !== 'supabase') {
      setMembershipCheck('ok');
      return;
    }
    try {
      const result = await readMyRooms();
      if (!result.rooms.some((item) => item.id === current.id)) {
        replaceRoomsFromServer(result.rooms, result.identities);
        navigate('/rooms?notice=room-removed', { replace: true });
        return;
      }
      setMembershipCheck('ok');
    } catch {
      // 조회 불능을 삭제로 오판하지 않습니다. 캐시 화면 대신 재시도 안내를 표시합니다.
      setMembershipCheck('error');
    }
  }, [id, navigate]);

  useEffect(() => {
    void verifyMembership();
    const onFocus = () => void verifyMembership();
    window.addEventListener('focus', onFocus);
    return () => window.removeEventListener('focus', onFocus);
  }, [verifyMembership]);



  // [D6-06 핫픽스] 일정 API 실패가 참여자/투표 조회까지 막지 않도록 독립 처리합니다.
  const refreshVotes = useCallback(async () => {
    const current = rooms.find((item) => item.id === id);
    if (!current) return;
    if (current.backend !== 'supabase') return;
    if (!current.sessionId) {
      setNotice('서버 회차 ID가 없어 조회할 수 없어요. 초대 링크에서 다시 입장해 주세요.');
      return;
    }
    setLoadingVotes(true);
    setScheduleAckLoading(true);
    const [votesResult, scheduleResult, responseResult, preferenceResult, ackResult] = await Promise.allSettled([
      readAvailability(current.sessionId),
      readSchedule(current.sessionId),
      responseStatus(current.sessionId),
      datePreference(current.sessionId),
      readScheduleAck(current.sessionId),
    ]);

    // [핵심] 집계 조회가 성공하면 일정 API의 성공 여부와 무관하게 먼저 화면에 반영합니다.
    if (votesResult.status === 'fulfilled') {
      const result = votesResult.value;
      updateRoom(current.id, (previous) => fromAvailability(previous, result));
      setMyServerMemberId(result.memberId);
    }
    if (scheduleResult.status === 'fulfilled') {
      const schedule = scheduleResult.value;
      updateRoom(current.id, (previous) => ({
        ...previous,
        ownerId: schedule.ownerMemberId,
        status: schedule.status,
        confirmedDate: schedule.confirmedDate ?? undefined,
        timeText: schedule.timeText,
        placeText: schedule.placeText,
        sharedMemo: schedule.memo,
      }));
      setMemo(schedule.memo);
    }

    // [D6-12] 불가능 날짜를 독립 조회해 기존 선호 조회 실패와 분리합니다.
    if (preferenceResult.status === 'fulfilled') {
      updateRoom(current.id, (previous) => ({
        ...previous,
        unavailable: unavailableByDate(preferenceResult.value),
      }));
    }

    // [D6-13] 일정 변경 확인 현황은 다른 조회와 독립적으로 처리합니다.
    if (ackResult.status === 'fulfilled') {
      setScheduleAck(ackResult.value.status === 'confirmed' ? ackResult.value : null);
      setScheduleAckError('');
    } else {
      setScheduleAck(null);
      setScheduleAckError(ackResult.reason instanceof Error ? ackResult.reason.message : '일정 확인 현황을 조회하지 못했어요.');
    }
    setScheduleAckLoading(false);

    // [D6-11] 응답 완료는 투표와 독립적으로 조회합니다.
    // 다른 API 실패 시에도 정상 수신된 응답 상태는 적용합니다.
    if (responseResult.status === 'fulfilled') {
      const statuses = new Map(responseResult.value.members.map((member) => [member.memberId, member]));
      updateRoom(current.id, (previous) => ({
        ...previous,
        members: previous.members.map((member) => {
          const status = statuses.get(member.id);
          return status ? {
            ...member,
            submitted: status.status === 'submitted',
            responseState: status.status,
            submittedAt: status.submittedAt,
            editedAt: status.editedAt,
          } : member;
        }),
      }));
      setResponseLoaded(true);
    } else {
      setResponseLoaded(false);
    }

    const errors = [
      votesResult.status === 'rejected'
        ? `참여자·투표 조회 실패: ${votesResult.reason instanceof Error ? votesResult.reason.message : '알 수 없는 오류'}`
        : null,
      scheduleResult.status === 'rejected'
        ? `일정 조회 실패: ${scheduleResult.reason instanceof Error ? scheduleResult.reason.message : '알 수 없는 오류'}`
        : null,
      responseResult.status === 'rejected'
        ? `응답 상태 조회 실패: ${responseResult.reason instanceof Error ? responseResult.reason.message : '알 수 없는 오류'}`
        : null,
      preferenceResult.status === 'rejected'
        ? `불가 날짜 조회 실패: ${preferenceResult.reason instanceof Error ? preferenceResult.reason.message : '알 수 없는 오류'}`
        : null,
      ackResult.status === 'rejected'
        ? '일정 재확인 조회 실패 (확정 일정 패널에서 확인해 주세요)'
        : null,
    ].filter(Boolean);
    setNotice(errors.length > 0 ? errors.join(' / ') : '최신 참여자·투표·일정 정보를 불러왔어요.');
    setLoadingVotes(false);
  }, [id, room?.sessionId, room?.backend]);

  // [사용자 식별] 브라우저 캐시 대신 서버가 검증한 memberId를 우선합니다.
  const [myServerMemberId, setMyServerMemberId] = useState<string | null>(null);

  useEffect(() => {
    if (membershipCheck === 'ok') void refreshVotes();
  }, [refreshVotes, membershipCheck]);

  if (room?.backend === 'supabase' && membershipCheck !== 'ok') {
    return (
      <div className="card not-found" role="status">
        <h1>{membershipCheck === 'checking' ? '모임 접근 권한 확인 중' : '모임 정보를 확인하지 못했어요'}</h1>
        {membershipCheck === 'error' && (
          <>
            <p>서버 연결을 확인한 뒤 다시 시도해 주세요.</p>
            <button className="btn btn-primary" onClick={() => { setMembershipCheck('checking'); void verifyMembership(); }}>다시 시도</button>
          </>
        )}
      </div>
    );
  }

  if (!room) {
    return (
      <div className="card not-found">
        <h1>모임을 찾을 수 없어요</h1>
        <Link className="btn btn-primary" to="/rooms">내 모임으로</Link>
      </div>
    );
  }

  const myMemberId = room.backend === 'supabase' ? (myServerMemberId ?? getMyMemberId(room.id)) : getMyMemberId(room.id);
  const owner = room.ownerId === myMemberId;
  const submitted = room.members.filter((member) => member.submitted).length;
  const isCollecting = room.status === 'collecting';

  // [조회] 달력/추천 날짜를 누르는 것만으로 투표 내용이 바뀌지 않습니다.
  const viewDate = (date: string) => {
    setChosen(date);
    setMonth(new Date(`${date}T12:00:00`));
    setShowSheet(true);
  };

  // [D6-12] 변경이 실제 발생한 경우에만 응답 완료가 자동 취소됩니다.
  // 서버에서는 세 상태 교체와 완료 취소를 동일 트랜잭션으로 처리합니다.
  const changePreference = (date: string, action: 'preferred' | 'unavailable' | 'clear') => {
    if (date < dayKey(new Date())) { setNotice('지난 날짜는 변경할 수 없어요.'); return; }
    if (!isCollecting || savingVote || savingResponse) return;
    if (!myMemberId) { setNotice('참여자 정보를 확인하는 중이에요.'); return; }
    const preferred = (room.available[date] ?? []).includes(myMemberId);
    const unavailable = (room.unavailable?.[date] ?? []).includes(myMemberId);
    const changed = action === 'preferred' ? !preferred : action === 'unavailable' ? !unavailable : preferred || unavailable;
    if (!changed) return;
    if (room.backend !== 'supabase' || !room.sessionId) {
      setNotice('실제 투표는 서버에 연결된 모임에서만 사용할 수 있어요.');
      return;
    }
    const originalAvailable = room.available;
    const originalUnavailable = room.unavailable ?? {};
    const originalMembers = room.members;
    const nextAvailable = {
      ...originalAvailable,
      [date]: (originalAvailable[date] ?? []).filter((memberId) => memberId !== myMemberId),
    };
    const nextUnavailable = {
      ...originalUnavailable,
      [date]: (originalUnavailable[date] ?? []).filter((memberId) => memberId !== myMemberId),
    };
    if (action === 'preferred') nextAvailable[date] = [...nextAvailable[date], myMemberId];
    if (action === 'unavailable') nextUnavailable[date] = [...nextUnavailable[date], myMemberId];
    updateRoom(room.id, (previous) => ({
      ...previous,
      available: nextAvailable,
      unavailable: nextUnavailable,
      members: previous.members.map((member) => member.id === myMemberId
        ? { ...member, submitted: false, responseState: action === 'clear' && !Object.values(nextAvailable).some(ids => ids.includes(myMemberId)) && !Object.values(nextUnavailable).some(ids => ids.includes(myMemberId)) ? 'unanswered' : 'draft', submittedAt: null }
        : member),
    }));
    // [모바일 UX] 응답 후 달력으로 복귀 (서버 실패 시 기존 오류 복원 로직 유지)
    setShowSheet(false);
    setSavingVote(true);
    void (async () => {
      try {
        await datePreference(room.sessionId!, action as PreferenceAction, date);
        await refreshVotes();
      } catch (error) {
        updateRoom(room.id, (previous) => ({ ...previous,
          available: originalAvailable,
          unavailable: originalUnavailable,
          members: originalMembers,
        }));
        setNotice(error instanceof Error ? error.message : '저장에 실패해서 이전 선택으로 복원했어요.');
      } finally { setSavingVote(false); }
    })();
  };

  // [초기화] 내 선호·불가 응답을 모두 해제하고, 실제 변경 시 완료 상태도 취소됩니다.
  const clearMine = () => {
    if (!isCollecting || savingVote || savingResponse || !room.sessionId || room.backend !== 'supabase') return;
    if (!myMemberId || !window.confirm('내가 표시한 선호·불가 날짜를 모두 초기화할까요?')) return;
    const originalAvailable = room.available;
    const originalUnavailable = room.unavailable ?? {};
    const originalMembers = room.members;
    const hasChoices = Object.values(originalAvailable).some(ids => ids.includes(myMemberId)) ||
      Object.values(originalUnavailable).some(ids => ids.includes(myMemberId));
    if (!hasChoices) { setNotice('초기화할 날짜 응답이 없어요.'); return; }
    updateRoom(room.id, previous => ({
      ...previous,
      available: Object.fromEntries(Object.entries(previous.available).map(([date, ids]) => [date, ids.filter(id => id !== myMemberId)])),
      unavailable: Object.fromEntries(Object.entries(previous.unavailable ?? {}).map(([date, ids]) => [date, ids.filter(id => id !== myMemberId)])),
      members: previous.members.map(m => m.id === myMemberId ? { ...m, submitted: false, responseState: 'unanswered', submittedAt: null } : m),
    }));
    setSavingVote(true);
    void (async () => {
      try {
        await datePreference(room.sessionId!, 'clear_all');
        await refreshVotes();
      } catch (error) {
        updateRoom(room.id, previous => ({ ...previous, available: originalAvailable, unavailable: originalUnavailable, members: originalMembers }));
        setNotice(error instanceof Error ? error.message : '초기화에 실패해 이전 상태로 복원했어요.');
      } finally { setSavingVote(false); }
    })();
  };

  // [응답 완료] 검토 종료 또는 명시적 완료 취소만 API로 전송합니다.
  const changeResponse = async (action: 'submit' | 'reopen') => {
    if (!room.sessionId || room.backend !== 'supabase' || !isCollecting || savingResponse || savingVote) return;
    if (action === 'submit') {
      const myVotes = Object.values(room.available).filter(ids => ids.includes(myMemberId || '')).length +
        Object.values(room.unavailable ?? {}).filter(ids => ids.includes(myMemberId || '')).length;
      const message = myVotes === 0
        ? '선택한 날짜가 없어요. 그래도 응답 완료로 표시할까요?'
        : '날짜 검토를 마쳤나요? 응답 완료로 표시할까요?';
      if (!window.confirm(message)) return;
    }
    setSavingResponse(true);
    try {
      await responseStatus(room.sessionId, action);
      await refreshVotes();
      setNotice(action === 'submit'
        ? '응답 완료로 표시했어요. 날짜를 바꾸면 자동으로 완료가 취소돼요.'
        : '응답 완료를 취소했어요. 기존 날짜 응답은 유지돼요.');
    } catch (error) {
      setNotice(error instanceof Error ? error.message : '응답 상태를 저장하지 못했어요.');
    } finally { setSavingResponse(false); }
  };

  // [D6-13] 현재 확정 버전을 확인합니다. 모임장은 확정 순간 확인한 것으로 처리됩니다.
  const acknowledgeConfirmed = async () => {
    if (!room.sessionId || !scheduleAck || scheduleAckSaving) return;
    setScheduleAckSaving(true);
    setScheduleAckError('');
    try {
      const next = await acknowledgeSchedule(room.sessionId);
      setScheduleAck(next);
      setNotice('확정 일정을 확인했어요. 일정 내용이 변경되면 다시 확인해야 해요.');
    } catch (error) {
      setScheduleAckError(error instanceof Error ? error.message : '일정 확인 저장에 실패했어요.');
    } finally {
      setScheduleAckSaving(false);
    }
  };

  // [재조율] 모임을 종료하지 않고 확정 정보만 해제합니다. 기존 투표는 유지합니다.
  const reopenConfirmed = async () => {
    if (!owner || room.status !== 'confirmed' || cancelling) return;
    if (!window.confirm('확정을 해제하고 다시 날짜를 조율할까요?\n기존 투표는 유지되며 다시 선택할 수 있어요.')) return;
    setCancelling(true);
    try {
      if (room.backend === 'supabase') {
        if (!room.sessionId) throw new Error('일정 회차 ID를 찾을 수 없어요.');
        await reopenSchedule(room.sessionId);
      }
      updateRoom(room.id, previous => ({ ...previous, status: 'collecting',
        confirmedDate: undefined, timeText: '', placeText: '', sharedMemo: '' }));
      setMemo('');
      setScheduleAck(null);
      setNotice('확정을 해제했어요. 기존 투표를 유지한 채 다시 조율할 수 있어요.');
    } catch (error) {
      setNotice(error instanceof Error ? error.message : '재조율에 실패했어요.');
    } finally { setCancelling(false); }
  };

  const copyInvite = async () => {
    try {
      if (room.backend !== 'supabase') {
        setNotice('테스트 화면에서는 실제 초대 링크를 복사할 수 없어요.');
        return;
      }
      const token = await getRoomInviteToken(room.id);
      const link = `${window.location.origin}/join/${encodeURIComponent(token)}`;
      await navigator.clipboard.writeText(link);
      setCopied(true);
      setNotice('초대 링크를 복사했어요.');
    } catch (caught) {
      setCopied(false);
      setNotice(caught instanceof Error ? caught.message : '초대 링크 복사에 실패했어요.');
    }
  };

  return (
    <>
      {/* [공통 헤더] 날짜 범위 설정 없이 방 생성 후 바로 달력으로 입장합니다. */}
      <div className="room-header card">
        <div className="room-info">
          <div className="row gap-8">
            <span className={`status-pill ${room.status}`}>
              {room.status === 'collecting' ? '● 일정 조율 중' : room.status === 'confirmed' ? '✓ 일정 확정' : '일정 취소'}
            </span>
            {room.title && <span className="muted small">{room.title}</span>}
          </div>
          <h1>{room.name}</h1>
          <p>{room.intro || '우리 모두 가능한 날짜를 찾아봐요.'}</p>
        </div>
        <div className="room-actions">
          <div className="room-copy-action">
            <button className="btn btn-secondary" onClick={copyInvite}>
              <Share2 size={17} /> <span>초대 링크 복사</span>
            </button>
            {copied && <small className="copy-feedback" role="status">링크를 복사했어요.</small>}
          </div>
          <RecoveryCodeButton roomId={room.id} enabled={room.backend === 'supabase'} />
          <RoomMenu room={room} myMemberId={myMemberId} isOwner={owner} />
        </div>
      </div>

      {room.backend === 'supabase' && (
        <p className="card room-server-info-notice" style={{ padding: 16, marginTop: 12 }} role="status">
          서버 연결 모임입니다. 투표와 일정 확정은 DB에 저장됩니다. 방 설정 및 다음 회차 UI는 아직 준비 중이에요.
        </p>
      )}
      {/* [달력 상시 표시] 방 생성 즉시 달력이 보입니다. */}
      <>
          {/* [응답 요약] 모임방별 참여자 및 응답 현황 */}
          {room.backend === 'supabase' && (
            <div className="row" style={{ justifyContent: 'flex-end', padding: '12px 0' }}>
              <button className="btn btn-secondary" onClick={() => void refreshVotes()} disabled={loadingVotes || savingVote}>
                <RefreshCw size={16} /> {loadingVotes ? '불러오는 중...' : '선택 현황 새로고침'}
              </button>
            </div>
          )}
          <div className="room-summary">
            <div className="summary-text">
              <div className="summary-icon"><Users size={20} /></div>
              <div>
                <strong>응답 현황</strong>
                <p>{room.backend === 'supabase'
                  ? (responseLoaded ? `${submitted}명 응답 완료 · ${room.members.length - submitted}명 미완료` : '응답 현황을 불러오는 중이거나 조회할 수 없어요.')
                  : `${room.members.length - submitted}명이 아직 응답하지 않았어요.`}</p>
              </div>
            </div>
            <div className="summary-progress">
              <strong>{room.backend === 'supabase' && !responseLoaded ? '—' : submitted}
                <span> / {room.members.length}명 완료</span>
              </strong>
              <div className="progress-track">
                <div style={{ width: `${(submitted / Math.max(room.members.length, 1)) * 100}%` }} />
              </div>
            </div>
          </div>

          {/* [달력 유지] 확정된 뒤에도 달력을 닫지 않습니다. */}
              <div className="room-layout">
                {/* [달력 영역] 개별 색상 + 인원 수를 동시에 표시합니다. */}
                <section className="card calendar-panel">
                  <span className="eyebrow">CALENDAR</span>
                  <h2>날짜별 선택 현황</h2>
                  <p className="muted small">{'날짜를 누르면 선택 현황을 조회하고, 오른쪽에서 선호·불가를 표시할 수 있어요.'}</p>

                  <div className="calendar-toolbar">
                    <div className="row gap-8">
                      <strong>{month.getFullYear()}년 {month.getMonth() + 1}월</strong>
                    </div>
                    <div className="row gap-8">
                      <button className="icon-button" aria-label="이전 달" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))}><ChevronLeft /></button>
                      <button className="icon-button" aria-label="다음 달" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))}><ChevronRight /></button>
                    </div>
                  </div>

                  {/* [D6-09] 멤버별 색상 범례를 달력 위에 배치합니다. */}
                  <div className="calendar-member-strip">
                    <span className="calendar-member-title">참여 멤버</span>
                    <MemberLegend members={responseLoaded || room.backend !== 'supabase' ? room.members : room.members.map((member) => ({ ...member, responseState: undefined }))} />
                  </div>
                  <CalendarGrid room={room} month={month} selected={chosen} onSelect={viewDate} myMemberId={myMemberId} />
                  {room.backend === 'supabase' && isCollecting && responseLoaded && (
                    <div className="response-action-panel">
                      <div>
                        <strong>내 날짜 응답</strong>
                        <p>날짜별 선호·불가를 검토했다면 완료를 눌러 주세요. 변경하면 자동으로 완료가 취소돼요.</p>
                      </div>
                      {room.members.find((member) => member.id === myMemberId)?.submitted ? (
                        <button className="btn btn-secondary" disabled={savingResponse || savingVote || loadingVotes} onClick={() => void changeResponse('reopen')}>
                          {savingResponse ? '저장 중...' : '응답 완료 취소'}
                        </button>
                      ) : (
                        <button className="btn btn-primary" disabled={savingResponse || savingVote || loadingVotes} onClick={() => void changeResponse('submit')}>
                          {savingResponse ? '저장 중...' : '내 날짜 응답 완료'}
                        </button>
                      )}
                    </div>
                  )}
                  <div className="calendar-key" aria-label="달력 표시 안내">
                    <span><i className="calendar-key-mark mine" />내 선택 날짜</span>
                    <span><i className="calendar-key-mark best" />최다 추천</span>
                    <span className="calendar-key-hint">색상 점 = 선호 멤버 · 하단 = 선호/불가 인원</span>
                  </div>

                  {/* [초기화] 기존 '응답 완료/다시 확인' 버튼을 대체합니다. */}
                  {isCollecting && (
                    <button className="btn btn-secondary full clear-selection-button" onClick={clearMine} disabled={savingVote || loadingVotes}>
                      <RotateCcw size={17} /> 내 선호·불가 날짜 초기화
                    </button>
                  )}
                </section>

                {/* [PC 우측 패널] 날짜 선택/해제 버튼은 여기에 위치합니다. */}
                <aside className="sidebar">
                  {room.status === 'confirmed' && (
                    <ConfirmedSchedule
                      room={room}
                      memo={memo}
                      isOwner={owner}
                      cancelling={cancelling}
                      onCancel={() => void reopenConfirmed()}
                      onEdit={() => navigate(`/rooms/${room.id}/confirm`)}
                      ack={scheduleAck}
                      ackLoading={scheduleAckLoading}
                      ackSaving={scheduleAckSaving}
                      ackError={scheduleAckError}
                      onAcknowledge={() => void acknowledgeConfirmed()}
                    />
                  )}
                  <section className="card detail-panel">
                    <DateDetail room={room} myMemberId={myMemberId} date={chosen} onPreference={isCollecting && !savingVote ? changePreference : undefined} />
                  </section>
                  <TopDates room={room} onChoose={viewDate} />
                  {owner && isCollecting && <button className="btn btn-primary full confirm-shortcut" onClick={() => navigate(`/rooms/${room.id}/confirm`)}>모임 날짜 확정하기</button>}
                </aside>
              </div>

              {/* [모바일] 날짜를 누르면 하단에서 동일한 상세·선택 버튼을 보여줍니다. */}
              {showSheet && chosen && (
                <div className="sheet-backdrop" onMouseDown={() => setShowSheet(false)}>
                  <div className="sheet" role="dialog" aria-modal="true" aria-label="날짜 상세" onMouseDown={(event) => event.stopPropagation()}>
                    <div className="sheet-handle" />
                    <DateDetail room={room} myMemberId={myMemberId} date={chosen} mobile onClose={() => setShowSheet(false)} onPreference={isCollecting && !savingVote ? changePreference : undefined} />
                  </div>
                </div>
              )}
      </>

      {/* [알림] 데모 상태 변경 안내 */}
      {notice && (
        <div className="inline-feedback room-notice" role="status">
          <Info size={17} /> {notice}
          <button onClick={() => setNotice('')} aria-label="닫기"><X size={16} /></button>
        </div>
      )}

    </>
  );
}
