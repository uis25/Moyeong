// 달력의 날짜 한 칸. 일정이 있으면 누를 수 있는 버튼(+팝업), 없으면 그냥 칸
import CalendarPopover from "./CalendarPopover";
import FavStar, { favoritesFirst } from "../../components/FavStar";
import { shortCategory } from "../../utils/policyStatus";
import { useApp } from "../../app/AppContext";

// 관심 정책은 칸 안에서 맨 앞에, 분야 글자 앞에 ★ (docs/differences.md 38번)
export default function CalendarDay({ date, day, col, isToday, starts, ends, cal }) {
  const { favorites } = useApp();
  const label = `${+date.slice(5, 7)}월 ${day}일${ends ? " 마감 " + ends.length + "건" : ""}${starts ? " 접수 시작 " + starts.length + "건" : ""}`;
  const className = `day${isToday ? " today" : ""}`;
  const inner = <>
    <span className="dn">{day}</span>
    {favoritesFirst(starts, ends, favorites).map(([p, k]) => <span className={k == "s" ? "cnt s" : "cnt"} key={k + p.id}><FavStar on={favorites.includes(p.id)} />{shortCategory(p)}</span>)}
  </>;
  if (!starts && !ends) return <div className={className} aria-label={label}>{inner}</div>;
  const open = cal.selected == date;
  return <div className="dcell" style={{ "--c": col }}>
    <button className={className} data-calday={date} aria-pressed={open} aria-expanded={open} aria-haspopup="dialog" aria-label={label}
      ref={el => { cal.dayRefs.current[date] = el }} onClick={() => cal.toggleDay(date)}>{inner}</button>
    {open ? <CalendarPopover date={date} col={col} starts={starts} ends={ends} onClose={cal.close} closeRef={cal.closeRef} /> : null}
  </div>;
}
