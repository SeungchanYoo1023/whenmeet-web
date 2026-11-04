import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Clipboard, Copy, Eye, EyeOff, KeyRound, UserPlus } from 'lucide-react';
import { PageHead } from '../components/Layout';
import { useRooms } from '../context/RoomsContext';
import { readMyRooms } from '../lib/myRooms';
import { ensureAnonymousSession } from '../lib/createRoom';
import type { Room } from '../data/mock';
import {
  joinByInvite,
  previewInvite,
  recoverByCode,
  type InvitePreview,
  type JoinResult,
} from '../lib/invite';

// [초대 화면] 서버에서 실제 모임 이름을 읽고 신규 가입/기존 참여 복구를 구분합니다.
export default function JoinPage() {
  const { token = '' } = useParams();
  const navigate = useNavigate();
  const { createRoom, setMyMemberId, replaceRoomsFromServer } = useRooms();

  const [preview, setPreview] = useState<InvitePreview | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [mode, setMode] = useState<'new' | 'existing'>('new');
  const [nickname, setNickname] = useState('');
  const [code, setCode] = useState('');
  const [showCode, setShowCode] = useState(false);
  const [error, setError] = useState('');
  const [joined, setJoined] = useState<JoinResult | null>(null);
  const [copied, setCopied] = useState(false);

  // [미리보기] 초대 토큰이 바뀌면 이전 방 정보는 버리고 다시 조회합니다.
  useEffect(() => {
    let cancelled = false;
    setPreview(null);
    setLoading(true);
    setError('');
    setJoined(null);

    // [자동 입장] 서버에서 현재 인증 계정의 실제 참여 여부를 확인합니다.
    // 링크 원문이나 브라우저의 임시 참여자 ID만으로 입장을 허용하지 않습니다.
    ensureAnonymousSession()
      .then(() => Promise.allSettled([previewInvite(token), readMyRooms()]))
      .then(([inviteResult, roomsResult]) => {
        if (cancelled) return;
        if (inviteResult.status === 'rejected') {
          setError(inviteResult.reason instanceof Error
            ? inviteResult.reason.message : '초대 링크를 확인하지 못했어요.');
          return;
        }
        const invite = inviteResult.value;
        setPreview(invite);
        if (roomsResult.status === 'fulfilled') {
          const verified = roomsResult.value;
          if (verified.rooms.some((room) => room.id === invite.roomId)) {
            replaceRoomsFromServer(verified.rooms, verified.identities);
            navigate(`/rooms/${invite.roomId}`, { replace: true });
          }
        } else {
          // 멤버 조회 오류를 가입 가능으로 오인하지 않도록 안내를 남깁니다.
          setError('자동 입장 정보를 확인하지 못했어요. 서버 연결을 확인하거나 복구키로 입장해 주세요.');
        }
      })
      .catch((caught: unknown) => {
        if (!cancelled) setError(caught instanceof Error ? caught.message : '인증 상태를 확인하지 못했어요.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => { cancelled = true; };
  }, [token]);

  // [화면 캐시] 가입·복구 결과를 표시만 할 수 있도록 기존 UI 형식으로 임시 구성합니다.
  // [주의] 다른 기기에서도 방/참여자 목록을 정확히 보려면 D6-03 서버 조회 연동이 필요합니다.
  function rememberRoom(result: JoinResult, displayName: string) {
    if (!preview) return;
    const room: Room = {
      id: result.roomId,
      name: preview.name,
      intro: preview.intro,
      title: preview.sessionTitle || preview.name,
      status: preview.status === 'confirmed' || preview.status === 'cancelled'
        ? preview.status : 'collecting',
      members: [{ id: result.memberId, nickname: displayName, no: 1, submitted: false }],
      ownerId: '', // [권한] 모임장 여부는 서버 조회 전까지 절대 추정하지 않습니다.
      available: {},
      backend: 'supabase',
      sessionId: result.sessionId || preview.sessionId,
    };
    // [캐시 갱신] 이미 목록에 있던 모임은 덮어쓰지 않습니다.
    createRoom(room);
    setMyMemberId(result.roomId, result.memberId);
  }

  // [가입/복구] 버튼 클릭 시에만 POST 요청합니다. 링크 미리보기만으로 가입하지 않습니다.
  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!preview || busy) return;
    setBusy(true);
    setError('');
    try {
      const result = mode === 'new'
        ? await joinByInvite(token, nickname.trim())
        : await recoverByCode(token, code.trim());
      rememberRoom(result, mode === 'new' ? nickname.trim() : '기존 참여자');
      setJoined(result);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : '입장에 실패했어요.');
    } finally {
      setBusy(false);
    }
  }

  async function copyRecoveryCode() {
    if (!joined?.recoveryCode) return;
    try {
      await navigator.clipboard.writeText(joined.recoveryCode);
      setCopied(true);
    } catch {
      setError('복사 권한이 없어요. 코드를 직접 선택해 복사해 주세요.');
    }
  }

  if (loading) {
    return (
      <div className="form-wrap">
        <PageHead title="초대 링크 확인 중" desc="모임 정보를 불러오고 있어요." />
      </div>
    );
  }

  if (!preview) {
    return (
      <div className="form-wrap">
        <PageHead title="초대 링크를 열 수 없어요" desc={error || '모임장에게 새로운 링크를 요청해 주세요.'} />
        <button className="btn btn-secondary" onClick={() => navigate('/')}>
          홈으로 돌아가기
        </button>
      </div>
    );
  }

  return (
    <div className="form-wrap">
      <PageHead
        eyebrow="JOIN MEETING"
        title="모임에 참여하기"
        desc="이 브라우저에 참여 기록이 있으면 바로 입장하고, 다른 기기에서는 복구키로 연결해요."
      />

      <div className="card join-card">
        {/* [방 정보] 서버에서 검증한 초대 토큰에 해당하는 모임 정보 */}
        <div className="invite-banner">
          <span>초대받은 모임</span>
          <h2>{preview.name}</h2>
          <p>{preview.intro}</p>
        </div>

        {joined ? (
          <div className="join-form">
            <h2>{joined.recovered ? '기존 참여자로 연결됐어요!' : '모임 참여가 완료됐어요!'}</h2>
            {joined.recoveryCode && (
              <div className="form-field">
                <label htmlFor="joined-code">개인 복구 코드 — 지금 복사해 보관하세요.</label>
                <input id="joined-code" value={joined.recoveryCode} readOnly />
                <button className="btn btn-secondary full" type="button" onClick={copyRecoveryCode}>
                  <Copy size={16} /> 개인 복구 코드 복사
                </button>
                {copied && <p className="muted small" role="status">복구 코드를 복사했어요.</p>}
              </div>
            )}
            <p className="muted small">
              복구 코드는 다시 조회할 수 없어요. 다른 기기에서 이 모임에 입장할 때 사용해요.
            </p>
            <p className="muted small">
              달력과 전체 참여자 데이터는 다음 연동 단계에서 서버 조회 기능을 연결할 예정이에요.
            </p>
            <button className="btn btn-primary full" type="button" onClick={() => navigate(`/rooms/${joined.roomId}`)}>
              모임 달력으로 이동
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="join-form">
            {mode === 'new' ? (
              <>
                <div className="center-icon"><UserPlus size={27} /></div>
                <h2>처음 참여하시나요?</h2>
                <p>모임에서 사용할 이름을 입력하세요.</p>
                <label>
                  닉네임
                  <input
                    maxLength={20}
                    required
                    value={nickname}
                    onChange={(event) => setNickname(event.target.value)}
                    placeholder="이름 또는 별명"
                    disabled={busy}
                  />
                </label>
                <button className="btn btn-primary full" type="submit" disabled={busy || !nickname.trim()}>
                  {busy ? '참여 중...' : '이름 설정하고 참여하기'}
                </button>
                <div className="switch-mode">
                  <span>이미 이 모임에 참여했나요?</span>
                  <button type="button" className="btn btn-secondary full" onClick={() => { setMode('existing'); setError(''); }}>
                    <KeyRound size={17} /> 기존 참여자로 입장하기
                  </button>
                </div>
              </>
            ) : (
              <>
                <div className="center-icon"><KeyRound size={27} /></div>
                <h2>기존 참여 기록 연결</h2>
                <p>이 모임에서 발급받은 개인 복구 코드를 입력하세요.</p>
                <label>
                  개인 복구 코드
                  <div className="input-action">
                    <input
                      autoComplete="off"
                      type={showCode ? 'text' : 'password'}
                      value={code}
                      onChange={(event) => setCode(event.target.value)}
                      placeholder="복구 코드 붙여넣기"
                      required
                      disabled={busy}
                    />
                    <button type="button" aria-label="복구 코드 표시 전환" onClick={() => setShowCode(!showCode)}>
                      {showCode ? <EyeOff size={19} /> : <Eye size={19} />}
                    </button>
                    <button type="button" aria-label="클립보드에서 붙여넣기" onClick={async () => {
                      try { setCode(await navigator.clipboard.readText()); }
                      catch { setError('클립보드 권한이 없어요. 직접 붙여넣어 주세요.'); }
                    }}>
                      <Clipboard size={18} />
                    </button>
                  </div>
                </label>
                <button className="btn btn-primary full" type="submit" disabled={busy || !code.trim()}>
                  {busy ? '복구 중...' : '기존 기록으로 입장하기'}
                </button>
                <button type="button" className="btn btn-plain full" onClick={() => { setMode('new'); setError(''); }}>
                  <ArrowLeft size={16} /> 처음 참여 화면으로
                </button>
              </>
            )}
            {error && <p role="alert" className="error">{error}</p>}
          </form>
        )}
      </div>
    </div>
  );
}
