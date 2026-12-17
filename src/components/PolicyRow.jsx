// 배지 + 정책명 링크 한 줄 (달력 일정·마감일 미정 목록). 정책명을 누르면 목록에서 해당 정책을 펼칩니다. 스타일: PolicyRow.css
// 관심 정책이면 정책명 앞에 ★ (docs/differences.md 38번). 링크 버튼이 inline-flex라 ★과 정책명을 한 span으로 묶어 같은 줄에 이어지게
import Badge from "./Badge";
import Button from "./Button";
import FavStar from "./FavStar";
import { useApp } from "../app/AppContext";

export default function PolicyRow({ policy, badge, badgeVariant }) {
  const { openPolicy, favorites } = useApp();
  return <div className="alr"><Badge variant={badgeVariant}>{badge}</Badge><Button variant="link" onClick={() => openPolicy(policy.id)}>{favorites.includes(policy.id) ? <span><FavStar on />{policy.title}</span> : policy.title}</Button></div>;
}
