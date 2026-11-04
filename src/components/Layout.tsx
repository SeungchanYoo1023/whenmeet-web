import { useEffect, useState } from 'react';
import { ArrowLeft, CalendarDays, LayoutDashboard, Plus, Moon, Sun } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import GoogleAccountConnect from './dashboard/GoogleAccountConnect';

// [공통 상단] 모든 화면에서 Google 계정 연동 UI를 찾을 수 있게 둡니다.
// 현재 버튼은 안내 모달만 표시하며 실제 로그인은 하지 않습니다.
export function Header() {
  const [dark,setDark]=useState(()=>{
    try { return localStorage.getItem('whenmeet-theme') === 'dark'; } catch { return false; }
  });
  useEffect(()=>{
    document.documentElement.dataset.theme=dark?'dark':'light';
    localStorage.setItem('whenmeet-theme',dark?'dark':'light');
  },[dark]);
  const themeButton=<button type="button" className="icon-button theme-switch" title={dark?'라이트 모드':'다크 모드'} aria-label={dark?'라이트 모드로 변경':'다크 모드로 변경'} aria-pressed={dark} onClick={()=>setDark(value=>!value)}>{dark?<Sun size={19}/>:<Moon size={19}/>}</button>;

  const path = useLocation().pathname;
  const navigate = useNavigate();

  return (
    <header className="site-header">
      <div className="header-inner">
        {/* [브랜드] 원본 로고의 심볼과 글자를 따로 표시해 깨짐을 줄입니다. */}
        <Link to="/" className="brand" aria-label="언제모여 홈">
          <img className="brand-symbol" src="/brand-symbol.png" alt="" aria-hidden="true" />
          <span>언제모여<span className="brand-q">?</span></span>
        </Link>

        {/* [PC 메뉴] 구글 연동 버튼을 네비게이션 맨 오른쪽에 표시합니다. */}
        <nav className="desktop-nav" aria-label="주 메뉴">
          <Link className={path === '/rooms' ? 'nav-active' : ''} to="/rooms">
            <LayoutDashboard size={17} /> 내 모임
          </Link>
          <Link className="nav-create" to="/create">
            <Plus size={17} /> 새 모임
          </Link>
          {themeButton}
          <GoogleAccountConnect />
        </nav>

        {/* [모바일 메뉴] Google 연동 UI도 노출합니다. */}
        <div className="mobile-nav">
          <button className="icon-button" type="button" onClick={() => navigate(-1)} aria-label="뒤로">
            <ArrowLeft size={19} />
          </button>
          <Link className="icon-button" to="/rooms" aria-label="내 모임">
            <CalendarDays size={19} />
          </Link>
          {themeButton}
          <GoogleAccountConnect />
        </div>
      </div>
    </header>
  );
}

// [화면 틀] 모든 페이지에 공통 헤더·푸터를 적용합니다.
export function Layout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Header />
      <main className="page-container">{children}</main>
      <footer className="footer">
        © 2026 언제모여? · 모임 일정 조율 서비스
      </footer>
    </>
  );
}

// [페이지 제목] 각 화면의 소제목과 설명에 쓰는 공통 컴포넌트입니다.
export function PageHead({ eyebrow, title, desc }: { eyebrow?: string; title: string; desc?: string }) {
  return (
    <div className="page-head">
      {eyebrow && <span className="eyebrow">{eyebrow}</span>}
      <h1>{title}</h1>
      {desc && <p>{desc}</p>}
    </div>
  );
}
