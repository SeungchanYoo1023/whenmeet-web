import { Link } from 'react-router-dom';
import { Plus, Sparkles } from 'lucide-react';

// [대시보드 제목] 소개 문구와 새 모임 버튼만 담당합니다.
export default function DashboardHeader() {
  return (
    <section className="dashboard-top">
      <div>
        <span className="dashboard-eyebrow">
          <Sparkles size={13} /> 실시간 모임 스케줄 · 스마트한 조율
        </span>
        <h1>내 모임 대시보드</h1>
        <p>여러 모임의 가능 날짜를 한곳에서 확인하고 조율해 보세요.</p>
      </div>

      <Link className="btn btn-primary" to="/create">
        <Plus size={17} /> 새 모임 만들기
      </Link>
    </section>
  );
}
