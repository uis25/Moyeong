// 마이페이지: 최근 본 정책 (자세히 보기를 연 순서, 최대 10개). ✕로 하나씩, '전체 지우기'로 한꺼번에 지움 (docs/differences.md 39번)
// 관심 정책·신청 기록에는 영향 없음. 스타일: MyPage.css
import Badge, { STATUS_VARIANT } from "../../components/Badge";
import Button from "../../components/Button";
import EmptyState from "../../components/EmptyState";
import { status, deadlineMeta } from "../../utils/policyStatus";
import { useApp } from "../../app/AppContext";
import "./MyPage.css";

export default function MyPageView() {
  const { policies, recent, openPolicy, removeRecentPolicy, clearRecentPolicies } = useApp();
  // 지금 목록에 없는 정책(시연용 날짜로 숨긴 정책 등)은 빼고 표시
  const list = recent.map(id => policies.find(p => p.id == id)).filter(Boolean);
  function clearAll() { if (window.confirm("최근 본 정책을 모두 지울까요?")) clearRecentPolicies() }
  return <>
    <div className="myhead">
      <h2>최근 본 정책 <span className="meta">{`${list.length}건`}</span></h2>
      {list.length ? <Button variant="outline" onClick={clearAll}>전체 지우기</Button> : null}
    </div>
    {list.length ? list.map(p => { const st = status(p); return <div className="alr myrow" key={p.id}>
      <Badge variant={STATUS_VARIANT[st]}>{st}</Badge>
      <div className="mytxt"><Button variant="link" onClick={() => openPolicy(p.id)}>{p.title}</Button><div className="meta">{deadlineMeta(p)}</div></div>
      <button type="button" className="myx" aria-label={`최근 본 정책에서 지우기: ${p.title}`} onClick={() => removeRecentPolicy(p.id)}><span aria-hidden="true">✕</span></button>
    </div> })
      : <EmptyState>아직 본 정책이 없어요<br />정책 카드의 자세히 보기를 열면 이곳에 모입니다.</EmptyState>}
  </>;
}
