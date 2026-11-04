import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { CalendarDays, CheckCircle2, Copy } from 'lucide-react';
import { PageHead } from '../components/Layout';
import { useRooms } from '../context/RoomsContext';
import { type Room } from '../data/mock';
import { createRoomOnServer, type CreatedRoom } from '../lib/createRoom';

// [모임 생성] 실제 Edge Function에 저장하고, 비밀값은 생성 직후 한 번만 보여줍니다.
export default function CreatePage() {
  const navigate = useNavigate();
  const { createRoom, setMyMemberId } = useRooms();
  const [name, setName] = useState('');
  const [intro, setIntro] = useState('');
  const [nickname, setNickname] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [created, setCreated] = useState<CreatedRoom | null>(null);
  const [copied, setCopied] = useState<'invite' | 'recovery' | null>(null);

  // [복사] 클립보드에만 사용하고 localStorage에 복구 코드/초대 토큰을 저장하지 않습니다.
  async function copyValue(value: string, type: 'invite' | 'recovery') {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(type);
    } catch {
      setError('복사에 실패했어요. HTTPS 또는 localhost 환경인지 확인해 주세요.');
    }
  }

  // [제출] 중복 클릭을 방지하고 서버가 발급한 UUID를 이용해 방을 표시합니다.
  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setError('');

    const input = { name: name.trim(), intro: intro.trim(), nickname: nickname.trim() };
    if (!input.name || !input.nickname) {
      setError('모임 이름과 모임장 닉네임을 입력해 주세요.');
      return;
    }

    setBusy(true);
    try {
      const result = await createRoomOnServer(input);

      // [표시용 캐시] 서버가 생성한 방 ID만 기존 대시보드 UI에 임시 표시합니다.
      // 참여/투표 데이터를 서버에서 조회하는 기능은 D6-02에서 연결합니다.
      const room: Room = {
        id: result.roomId,
        name: input.name,
        intro: input.intro,
        title: input.name,
        status: 'collecting',
        members: [{ id: result.memberId, nickname: input.nickname, no: 1, submitted: false }],
        available: {},
        ownerId: result.memberId,
        backend: 'supabase',
        sessionId: result.sessionId,
      };
      createRoom(room);
      setMyMemberId(result.roomId, result.memberId);
      setCreated(result);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : '모임 생성에 실패했어요.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="form-wrap">
      <PageHead
        eyebrow="NEW MEETING"
        title="새 모임 만들기"
        desc="별도 날짜 설정 없이 모임을 만들고, 달력에서 원하는 날짜를 선택해요."
      />

      {created ? (
        <section className="card form-card" aria-live="polite">
          <div className="form-section-title">
            <CheckCircle2 size={27} color="#6253E6" />
            <div>
              <h2>모임이 실제 DB에 생성됐어요!</h2>
              <p>초대 링크와 개인 복구 코드를 지금 안전하게 보관해 주세요.</p>
            </div>
          </div>

          {/* [초대] D6-02부터 실제 가입/복구 API가 연결된 링크입니다. */}
          <div className="form-field">
            <label htmlFor="new-room-invite">초대 링크</label>
            <input
              id="new-room-invite"
              readOnly
              value={`${window.location.origin}/join/${encodeURIComponent(created.inviteToken)}`}
            />
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => copyValue(`${window.location.origin}/join/${encodeURIComponent(created.inviteToken)}`, 'invite')}
            >
              <Copy size={16} /> 초대 링크 복사
            </button>
            {copied === 'invite' && <p role="status" className="muted small">링크를 복사했어요.</p>}
          </div>

          {/* [복구 코드] 재확인 API를 구현하기 전에는 이 화면에서만 코드 원문을 볼 수 있습니다. */}
          <div className="form-field">
            <label htmlFor="new-room-recovery">모임장 개인 복구 코드</label>
            <input id="new-room-recovery" value={created.recoveryCode} readOnly />
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => copyValue(created.recoveryCode, 'recovery')}
            >
              <Copy size={16} /> 복구 코드 복사
            </button>
            {copied === 'recovery' && <p role="status" className="muted small">복구 코드를 복사했어요.</p>}
            <p className="muted small">복구 코드는 분실하면 다시 조회할 수 없어요. 안전하게 보관해 주세요.</p>
          </div>

          <p className="form-disclaimer">
            모임 생성과 초대·복구는 실제 서버에 연결됐어요. 달력·투표는 다음 단계에서 연결돼요.
          </p>
          <button className="btn btn-primary full" onClick={() => navigate(`/rooms/${created.roomId}`)}>
            달력 화면으로 이동
          </button>
        </section>
      ) : (
        <form className="card form-card" onSubmit={handleSubmit}>
          <div className="form-section-title">
            <span className="step-icon"><CalendarDays size={20} /></span>
            <div>
              <h2>모임 기본 정보</h2>
              <p>참여자에게 표시될 내용이에요.</p>
            </div>
          </div>

          <label>
            모임 이름 <b>*</b>
            <input
              maxLength={60}
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="모임 이름을 설정해주세요"
              disabled={busy}
              required
            />
          </label>

          <label>
            모임 소개
            <textarea
              maxLength={200}
              value={intro}
              onChange={(event) => setIntro(event.target.value)}
              placeholder="모임에 관한 소개글을 설정해주세요"
              rows={3}
              disabled={busy}
            />
          </label>

          <label>
            내 닉네임 (모임장) <b>*</b>
            <input
              maxLength={20}
              value={nickname}
              onChange={(event) => setNickname(event.target.value)}
              placeholder="이름을 설정해주세요"
              disabled={busy}
              required
            />
          </label>

          {error && <p className="error" role="alert">{error}</p>}
          <button type="submit" className="btn btn-primary full" disabled={busy}>
            {busy ? '모임 생성 중...' : '모임 만들기'}
          </button>
          <p className="form-disclaimer">이 버튼을 누르면 whenmeet_dev에 실제 모임이 생성됩니다.</p>
        </form>
      )}
    </div>
  );
}
