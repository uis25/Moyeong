// 달력 화면 내용 (월 이동 · 범례 · 달력 · 이번 달 일정 · 마감일 미정 정책)
import Button from "../../components/Button";
import PolicyRow from "../../components/PolicyRow";
import CalendarGrid from "./CalendarGrid";
import { favoritesFirst } from "../../components/FavStar";
import useMobile from "../../hooks/useMobile";
import { useApp } from "../../app/AppContext";

/** 날짜별로 정책 묶기 { "YYYY-MM-DD": [정책] } (해당 달만) */
function groupByDate(policies, field, prefix) {
  const out = {};
  policies.forEach(p => { const d = p[field]; if (d && d.startsWith(prefix)) (out[d] = out[d] || []).push(p) });
  return out;
}

export default function CalendarBody({ cal, policies, prefix }) {
  const ends = groupByDate(policies, "applicationEnd", prefix), starts = groupByDate(policies, "applicationStart", prefix);
  const dates = [...new Set([...Object.keys(ends), ...Object.keys(starts)])].sort();
  const monthRows = dates.flatMap(d => {
    const md = d.slice(5).replace("-", "/");
    return [...(starts[d] || []).map(p => <PolicyRow key={"s" + d + p.id} policy={p} badge={`${md} 접수 시작`} badgeVariant="ok" />),
      ...(ends[d] || []).map(p => <PolicyRow key={"e" + d + p.id} policy={p} badge={`${md} 마감`} badgeVariant="dd" />)];
  });
  const undecided = policies.filter(p => !p.applicationEnd);
  const mobile = useMobile();
  const { favorites } = useApp();

  // 모바일: 월 이동 막대 · 오른쪽 범례 · 꽉 찬 달력. 날짜를 누르면 아래 목록이 그날 일정으로 (docs/differences.md 48번)
  if (mobile) {
    const sel = cal.selected, md = sel && sel.slice(5).replace("-", "/");
    const dayRows = sel ? favoritesFirst(starts[sel], ends[sel], favorites).map(([p, k]) => k == "s"
      ? <PolicyRow key={"s" + p.id} policy={p} badge={`${md} 접수 시작`} badgeVariant="ok" />
      : <PolicyRow key={"e" + p.id} policy={p} badge={`${md} 마감`} badgeVariant="dd" />) : null;
    return <>
      <div className="top">
        <button type="button" className="calnav" data-calnav="-1" aria-label="이전 달" onClick={() => cal.moveMonth(-1)}>‹</button>
        <h2>{`${cal.year}년 ${cal.month + 1}월`}</h2>
        <button type="button" className="calnav" data-calnav="1" aria-label="다음 달" onClick={() => cal.moveMonth(1)}>›</button>
      </div>
      <div className="calleg" aria-hidden="true"><span className="mk s">시작</span>접수 시작<span className="mk">마감</span>마감일<span>★ 관심</span></div>
      <CalendarGrid cal={cal} prefix={prefix} starts={starts} ends={ends} mobile />
      <div className="calbelow">
        <h3>{sel ? `${+sel.slice(5, 7)}월 ${+sel.slice(8)}일 일정` : "이번 달 일정"}</h3>
        <div className="clist">{sel ? dayRows : monthRows.length ? monthRows : <div className="meta">이번 달 접수 시작·마감 일정 없음</div>}</div>
        <h3>마감일이 정해지지 않은 정책 <span className="meta">{`${undecided.length}건`}</span></h3>
        <div className="clist">{(cal.showAll ? undecided : undecided.slice(0, 6)).map(p => <PolicyRow key={p.id} policy={p} badge="확인 필요" badgeVariant="chk" />)}</div>
        {undecided.length > 6 ? <Button variant="outline" className="calmore" aria-expanded={cal.showAll} onClick={() => cal.setShowAll(a => !a)}>{cal.showAll ? "접기" : `${undecided.length}건 모두 보기`}</Button> : null}
        <div className="note">날짜를 누르면 그날 일정을 볼 수 있습니다. 공개된 공고 기준이며, 실제 일정은 공식 공고문에서 확인하시기 바랍니다.</div>
      </div>
    </>;
  }

  return <>
    <div className="top">
      <Button variant="outline" data-calnav="-1" aria-label="이전 달" onClick={() => cal.moveMonth(-1)}>‹</Button>
      <h2 style={{ margin: 0 }}>{`${cal.year}년 ${cal.month + 1}월 신청 일정`}</h2>
      <Button variant="outline" data-calnav="1" aria-label="다음 달" onClick={() => cal.moveMonth(1)}>›</Button>
    </div>
    <div className="calleg" aria-hidden="true"><span className="cnt s">접수 시작</span><span className="cnt">마감</span></div>
    <CalendarGrid cal={cal} prefix={prefix} starts={starts} ends={ends} />
    <h3 style={{ fontSize: 16, margin: "20px 0 4px" }}>이번 달 일정</h3>
    <div className="clist">{monthRows.length ? monthRows : <div className="meta">이번 달 접수 시작·마감 일정 없음</div>}</div>
    <h3 style={{ fontSize: 16, margin: "20px 0 4px" }}>마감일이 정해지지 않은 정책 <span className="meta">{`${undecided.length}건`}</span></h3>
    <div className="clist">{(cal.showAll ? undecided : undecided.slice(0, 6)).map(p => <PolicyRow key={p.id} policy={p} badge="확인 필요" badgeVariant="chk" />)}</div>
    {undecided.length > 6 ? <Button variant="outline" className="calmore" aria-expanded={cal.showAll} onClick={() => cal.setShowAll(a => !a)}>{cal.showAll ? "접기" : `${undecided.length}건 모두 보기`}</Button> : null}
    <div className="note">날짜를 누르면 그날 일정을 볼 수 있습니다. 공개된 공고 기준이며, 실제 일정은 공식 공고문에서 확인하시기 바랍니다.</div>
  </>;
}
