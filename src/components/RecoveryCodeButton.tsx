import { useState } from 'react';
import { KeyRound, X, Copy, RefreshCw } from 'lucide-react';
import { rotateRoomRecoveryCode } from '../lib/roomCredentials';

type Props = { roomId: string; enabled: boolean };

// 복구키 원문은 DB에 저장되지 않아 조회할 수 없습니다. 재발급 후 한 번만 표시합니다.
export function RecoveryCodeButton({ roomId, enabled }: Props) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [recoveryCode, setRecoveryCode] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  function close() {
    setOpen(false);
    setRecoveryCode('');
    setMessage('');
    setError('');
  }

  async function issueNewCode() {
    if (busy || !enabled) return;
    setBusy(true);
    setError('');
    setMessage('');
    try {
      const code = await rotateRoomRecoveryCode(roomId);
      setRecoveryCode(code);
      setMessage('새 복구키가 발급됐어요. 다른 기기에서 사용할 수 있도록 안전하게 보관해 주세요.');
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : '복구키 재발급에 실패했어요.');
    } finally {
      setBusy(false);
    }
  }

  async function copyCode() {
    if (!recoveryCode) return;
    try {
      await navigator.clipboard.writeText(recoveryCode);
      setMessage('복구키를 복사했어요.');
    } catch {
      setError('복사에 실패했어요. 아래 코드를 직접 선택해 복사해 주세요.');
    }
  }

  return (
    <>
      <button type="button" className="btn btn-secondary" disabled={!enabled} onClick={() => setOpen(true)}>
        <KeyRound size={17} /> <span>개인 복구키 재발급·복사</span>
      </button>
      {open && (
        <div className="modal-backdrop" onMouseDown={close}>
          <section className="modal" role="dialog" aria-modal="true" aria-label="개인 복구키" onMouseDown={(event) => event.stopPropagation()}>
            <div className="row space-between">
              <h2>다른 기기에서 참여 기록 복구</h2>
              <button className="icon-button" type="button" aria-label="닫기" onClick={close}><X /></button>
            </div>
            <p>같은 브라우저에서는 복구키 없이 입장할 수 있어요. 다른 기기에서는 개인 복구키로 기존 참여 기록을 연결해요.</p>
            {!recoveryCode ? (
              <>
                <p className="credential-warning">기존 복구키의 원문은 다시 조회할 수 없어요. 새로 발급하면 이전 복구키는 사용할 수 없지만, 이미 연결된 기기는 그대로 유지돼요.</p>
                <button className="btn btn-primary full" type="button" disabled={busy} onClick={() => void issueNewCode()}>
                  <RefreshCw size={17} /> {busy ? '재발급 중...' : '새 복구키 발급하기'}
                </button>
              </>
            ) : (
              <div className="form-field">
                <label htmlFor="rotated-recovery-code">새 개인 복구키 (이번 화면에서만 표시)</label>
                <input id="rotated-recovery-code" value={recoveryCode} readOnly onFocus={(event) => event.currentTarget.select()} />
                <button className="btn btn-primary full" type="button" onClick={() => void copyCode()}>
                  <Copy size={17} /> 복구키 복사
                </button>
              </div>
            )}
            {message && <p className="muted small" role="status">{message}</p>}
            {error && <p className="error" role="alert">{error}</p>}
            <button className="btn btn-secondary full" type="button" onClick={close}>닫기</button>
          </section>
        </div>
      )}
    </>
  );
}
