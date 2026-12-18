// 모바일 목록 위 고정 막대: [내 조건 N] 버튼(내 조건 시트 열기) + 고른 조건 칩(✕로 하나씩 해제, 옆으로 밀어서 봄)
// 넓은 화면에서는 그리지 않음 (docs/differences.md 48번). 스타일: styles/mobile.css
import { EXPERIENCE_LABELS, BUSINESS_OPTIONS } from "../../constants/conditions";
import useMobile from "../../hooks/useMobile";
import { useApp } from "../../app/AppContext";

/** 고른 조건 → [[글자, 해제 동작], ...] */
function appliedChips(c, { changeCondition, toggleFilter }) {
  const out = [];
  if (c.birthYear !== "") out.push([`${c.birthYear}년생`, () => changeCondition("birthYear", "")]);
  if (c.region) out.push([c.region, () => changeCondition("region", "")]);
  if (c.exp !== "") out.push([EXPERIENCE_LABELS[+c.exp], () => changeCondition("exp", "")]);
  if (c.biz !== "") out.push([`경영체 ${BUSINESS_OPTIONS.find(([v]) => v == c.biz)?.[1] ?? ""}`, () => changeCondition("biz", "")]);
  c.cats.forEach(x => out.push([x, () => toggleFilter("cats", x)]));
  c.sts.forEach(x => out.push([x, () => toggleFilter("sts", x)]));
  return out;
}

export default function MobileFilterBar() {
  const app = useApp();
  const { view, conditions, condOpen, setCondOpen } = app;
  const mobile = useMobile();
  if (!mobile || view != "list") return null;
  const chips = appliedChips(conditions, app);
  return <div className="mfbar">
    <button type="button" className="mfopen" aria-haspopup="dialog" aria-expanded={condOpen} onClick={() => setCondOpen(true)}>
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M4 6h9M17 6h3M4 12h3M11 12h9M4 18h11M19 18h1" /><circle cx="15" cy="6" r="2" /><circle cx="9" cy="12" r="2" /><circle cx="17" cy="18" r="2" /></svg>
      내 조건{chips.length ? ` ${chips.length}` : ""}
    </button>
    {chips.length
      ? <div className="mfchips">{chips.map(([label, remove]) => <button type="button" key={label} className="mfchip" aria-label={`${label} 조건 해제`} onClick={remove}>{label}
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg></button>)}</div>
      : <span className="mfhint">조건을 넣으면 맞는 정책부터 보여요</span>}
  </div>;
}
