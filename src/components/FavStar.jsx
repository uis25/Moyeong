// 관심 정책 표시 ★ (달력 날짜 칸·일정 목록에서 정책명 앞). 화면 읽기 프로그램은 읽지 않음. 스타일: FavStar.css
import "./FavStar.css";

export default function FavStar({ on }) {
  return on ? <span className="favstar" aria-hidden="true">★ </span> : null;
}

/** 관심 정책을 앞으로: [[정책, "s"(접수 시작)|"e"(마감)], ...] — 관심 → 그 외 순서, 각각 안에서는 접수 시작 → 마감 */
export function favoritesFirst(starts = [], ends = [], favorites) {
  const all = [...starts.map(p => [p, "s"]), ...ends.map(p => [p, "e"])];
  return [...all.filter(([p]) => favorites.includes(p.id)), ...all.filter(([p]) => !favorites.includes(p.id))];
}
