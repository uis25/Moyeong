// 목록 위 막대 (검색 결과 수 · 정렬 · 숨기기 옵션)
// 모바일: 숨기기 옵션 두 개를 윗줄에, 아랫줄에 결과 수와 정렬 (docs/differences.md 48번)
import Select from "../../components/Select";
import { SORT_OPTIONS } from "../../constants/conditions";
import useMobile from "../../hooks/useMobile";
import { useApp } from "../../app/AppContext";

export default function ResultBar() {
  const { view, list, sort, hideMismatch, hideClosed, refs, changeSort, changeHideMismatch, changeHideClosed } = useApp();
  const options = [["hide", "조건 불일치 숨기기", hideMismatch, changeHideMismatch], ["hideend", "마감 정책 숨기기", hideClosed, changeHideClosed]];
  const checks = options.map(([id, text, checked, onChange]) => <label className="ck" key={id}><input type="checkbox" id={id} checked={checked} onChange={e => onChange(e.target.checked)} />{" " + text}</label>);
  if (useMobile()) return <div className="bar" ref={refs.bar} style={{ display: view == "list" ? "" : "none" }}>
    <div className="bchecks">{checks}</div>
    <div className="brow"><strong id="cnt">{`검색 결과 ${list.length}건`}</strong>
      <div className="sl"><span id="sort-l" className="sr">정렬</span><Select id="sort" labelledBy="sort-l" value={sort} options={SORT_OPTIONS} onChange={changeSort} /></div></div>
  </div>;
  return <div className="bar" ref={refs.bar} style={{ display: view == "list" ? "" : "none" }}>
    <strong id="cnt">{`검색 결과 ${list.length}건`}</strong>
    <div>
      <div className="sl"><span id="sort-l">정렬</span><Select id="sort" labelledBy="sort-l" value={sort} options={SORT_OPTIONS} onChange={changeSort} /></div>
      {checks}
    </div>
  </div>;
}
