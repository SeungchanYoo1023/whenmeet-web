import { ArrowRight, Plus } from 'lucide-react';
import { Link } from 'react-router-dom';

// [새 모임 카드] 모임 목록의 마지막 칸에 항상 표시하는 개설 바로가기입니다.
export default function CreateRoomTile() {
  return (
    <Link className="dashboard-create-tile" to="/create">
      <span className="dashboard-create-icon" aria-hidden="true">
        <Plus size={24} />
      </span>

      <strong>새로운 모임 개설하기</strong>
      <span className="dashboard-create-description">
        새로운 모임을 만들고
        <br />
        친구들에게 링크를 보내보세요.
      </span>

      <span className="dashboard-create-action">
        바로 생성하기 <ArrowRight size={14} />
      </span>
    </Link>
  );
}
