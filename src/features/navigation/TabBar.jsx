// 모바일 하단 탭 (홈 · 정책 · 달력 · 신청 기록 · 마이). 넓은 화면에서는 그리지 않음
// 탭 구성은 아직 정하는 중 (docs/differences.md 48번). 스타일: styles/mobile.css
import { TAB_ITEMS } from "../../constants/navigation";
import useMobile from "../../hooks/useMobile";
import { useApp } from "../../app/AppContext";

const PATHS = {
  home: "M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z",
  list: "M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01",
  cal: "M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2zM3 10h18M8 3v4M16 3v4",
  rec: "M9 4h6v3H9zM7 5H5v16h14V5h-2M8 12l2 2 4-4M8 17h8",
  my: "M12 4a4 4 0 1 1 0 8 4 4 0 0 1 0-8zM4 21c0-4 4-6 8-6s8 2 8 6",
};

export default function TabBar() {
  const { view, goView } = useApp();
  if (!useMobile()) return null;
  return <nav className="tabbar" aria-label="주요 메뉴">
    {TAB_ITEMS.map(([key, label]) => {
      const on = view == key;
      return <a key={key} href="#" className={on ? "on" : undefined} aria-current={on ? "page" : undefined}
        onClick={e => { e.preventDefault(); goView(key); window.scrollTo({ top: 0 }) }}>
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={PATHS[key]} /></svg>{label}
      </a>;
    })}
  </nav>;
}
