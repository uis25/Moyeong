// 모바일 내 조건: 화면 아래에서 올라오는 시트 (docs/differences.md 48번). 스타일: styles/mobile.css
// 넓은 화면과 순서가 다름: 직접 입력하는 내 정보(출생연도 · 지역 · 경력 · 경영체 등록)가 맨 위, 그 아래 카테고리 · 모집 상태
// 조건 불일치 숨기기 · 마감 정책 숨기기는 시트 대신 목록 위에 (ResultBar)
import { useEffect, useRef } from "react";
import Chip from "../../components/Chip";
import SelectField from "./SelectField";
import useDocumentEvent from "../../hooks/useDocumentEvent";
import { CATEGORIES, STATUSES, REGIONS, EXPERIENCE_LABELS, BUSINESS_OPTIONS } from "../../constants/conditions";
import { TODAY } from "../../utils/date";
import { useApp } from "../../app/AppContext";

function ChipGroup({ id, label, options, selected, onToggle }) {
  return <>
    <h3 id={`${id}-l`}>{label}</h3>
    <div className="chips" id={id} role="group" aria-labelledby={`${id}-l`}>
      {options.map(x => <Chip key={x} pressed={selected.includes(x)} onClick={() => onToggle(x)}>{x}</Chip>)}
    </div>
  </>;
}

export default function ConditionsSheet() {
  const { view, condOpen, setCondOpen, conditions: c, list, refs, changeCondition, toggleFilter, resetAll } = useApp();
  const open = condOpen && view == "list";
  const closeRef = useRef(null);

  // 여는 동안 뒤 화면 스크롤 막기 · 열면 닫기 버튼으로, 닫으면 [내 조건] 버튼으로 포커스
  useEffect(() => {
    if (!open) return;
    document.documentElement.classList.add("navlock");
    closeRef.current?.focus({ preventScroll: true });
    return () => { document.documentElement.classList.remove("navlock"); document.querySelector(".mfopen")?.focus({ preventScroll: true }) };
  }, [open]);
  useDocumentEvent("keydown", e => { if (open && e.key == "Escape" && !e.target.closest("[data-sel]")) setCondOpen(false) });

  if (!open) return null;
  const close = () => setCondOpen(false);
  return <>
    <div className="sdim" aria-hidden="true" onClick={close} />
    <section className="csheet" role="dialog" aria-modal="true" aria-labelledby="csheet-t">
      <span className="sgrab" aria-hidden="true" />
      <div className="shead"><h2 id="csheet-t">내 조건</h2>
        <button type="button" className="sx" aria-label="닫기" ref={closeRef} onClick={close}><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg></button>
      </div>
      <div className="sbody">
        <h3>내 정보</h3>
        <div className="row">
          <div><label htmlFor="age">출생연도</label><input id="age" ref={refs.age} type="number" inputMode="numeric" min="1900" max={TODAY.getFullYear()} placeholder="예: 1994" value={c.birthYear} onChange={e => changeCondition("birthYear", e.target.value)} /></div>
          <SelectField id="reg" label="영농 지역" value={c.region} options={REGIONS.map(r => [r, r])} onChange={v => changeCondition("region", v)} />
          <SelectField id="exp" label="영농경력" value={c.exp} options={EXPERIENCE_LABELS.map((l, i) => [String(i), l])} onChange={v => changeCondition("exp", v)} />
          <SelectField id="biz" label="농업경영체 등록" value={c.biz} options={BUSINESS_OPTIONS} onChange={v => changeCondition("biz", v)} />
        </div>
        <hr />
        <ChipGroup id="cats" label="카테고리" options={CATEGORIES} selected={c.cats} onToggle={x => toggleFilter("cats", x)} />
        <ChipGroup id="sts" label="모집 상태" options={STATUSES} selected={c.sts} onToggle={x => toggleFilter("sts", x)} />
      </div>
      <div className="sfoot">
        <button type="button" className="sreset" onClick={resetAll}>전체 초기화</button>
        <button type="button" className="sgo" onClick={close}>{`정책 ${list.length}개 보기`}</button>
      </div>
    </section>
  </>;
}
