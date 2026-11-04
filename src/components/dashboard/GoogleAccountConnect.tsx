import { useState } from 'react';
import { X } from 'lucide-react';

// [구글 계정 연동 UI] 버튼과 설명만 구현합니다. 실제 OAuth 요청은 하지 않습니다.
export default function GoogleAccountConnect() {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        className="dashboard-google-connect"
        onClick={() => setOpen(true)}
      >
        <span className="google-g" aria-hidden="true">G</span>
        Google 계정 연결
        <span className="coming-soon">준비 중</span>
      </button>

      {open && (
        <div className="modal-backdrop" onClick={() => setOpen(false)}>
          <section
            className="modal google-connect-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="google-connect-title"
            onClick={(event) => event.stopPropagation()}
          >
            <button
              className="google-close"
              type="button"
              aria-label="닫기"
              onClick={() => setOpen(false)}
            >
              <X size={19} />
            </button>
            <span className="google-dialog-icon" aria-hidden="true">G</span>
            <h2 id="google-connect-title">Google 계정 연동</h2>
            <p>추후 구글 계정을 연결해 여러 기기에서 내 모임에 접근할 수 있도록 준비할 예정이에요.</p>
            <p className="google-disclaimer">현재는 UI 미리보기이며 로그인이나 계정 연결은 실행되지 않습니다.</p>
            <button className="btn btn-primary full" type="button" onClick={() => setOpen(false)}>
              확인
            </button>
          </section>
        </div>
      )}
    </>
  );
}
