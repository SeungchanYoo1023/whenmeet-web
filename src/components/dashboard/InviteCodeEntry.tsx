import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { KeyRound } from 'lucide-react';
import { useRooms } from '../../context/RoomsContext';

// [초대코드 입력] 현재 브라우저에 저장된 방별 ID 또는 데모 초대코드를 처리합니다.
// 나중에 Edge API를 연결할 때 검증 요청으로 교체해야 합니다.
export default function InviteCodeEntry() {
  const navigate = useNavigate();
  const { rooms } = useRooms();
  const [code, setCode] = useState('');
  const [message, setMessage] = useState('');

  function handleJoin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = code.trim();

    if (!value) {
      setMessage('초대코드를 입력해 주세요.');
      return;
    }

    // [방별 입장] 현재 브라우저에 저장된 모임 ID 또는 초대 URL을 인식합니다.
    const roomId = (() => {
      try {
        const candidate = new URL(value, window.location.origin);
        const match = candidate.pathname.match(/^\/join\/([^/]+)$/);
        return match ? decodeURIComponent(match[1]) : value;
      } catch {
        return value;
      }
    })();
    if (rooms.some((room) => room.id === roomId)) {
      navigate(`/join/${encodeURIComponent(roomId)}`);
      return;
    }

    // [기존 예시] 예시 초대 코드는 유지합니다.
    if (value === 'demo-invite' || value === 'WM-7829-JAVA') {
      navigate('/join/demo-invite');
      return;
    }

    setMessage('해당 모임을 이 브라우저에서 찾지 못했어요. 다른 기기 초대는 Supabase 연결 후 지원됩니다.');
  }

  return (
    <section className="invite-entry" aria-label="초대코드로 모임 입장">
      <div className="invite-entry-intro">
        <span className="invite-entry-icon"><KeyRound size={20} /></span>
        <div>
          <strong>초대코드가 있으신가요?</strong>
          <p>친구에게 받은 코드를 입력하고 모임에 참여해 보세요.</p>
        </div>
      </div>

      <form className="invite-entry-form" onSubmit={handleJoin}>
        <label className="sr-only" htmlFor="dashboard-invite">모임 초대코드</label>
        <input
          id="dashboard-invite"
          value={code}
          onChange={(event) => {
            setCode(event.target.value);
            setMessage('');
          }}
          placeholder="예: WM-7829-JAVA"
          autoComplete="off"
        />
        <button type="submit" className="btn btn-secondary">입장하기</button>
      </form>

      {message && <p className="invite-entry-message" role="status">{message}</p>}
    </section>
  );
}
