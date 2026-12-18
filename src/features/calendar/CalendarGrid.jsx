// 한 달 달력 (요일 머리 · 1일 앞 빈칸 · 날짜 칸)
import CalendarDay from "./CalendarDay";
import { TODAY, pad2, ymd } from "../../utils/date";

const WEEKDAYS = ["일", "월", "화", "수", "목", "금", "토"];

// mobile: 1일 앞·말일 뒤 빈칸에 지난달·다음 달 날짜를 흐리게 채워 한 달을 꽉 찬 달력으로 (docs/differences.md 48번)
export default function CalendarGrid({ cal, prefix, starts, ends, mobile }) {
  const first = new Date(cal.year, cal.month, 1).getDay(), days = new Date(cal.year, cal.month + 1, 0).getDate(), today = ymd(TODAY);
  const cells = WEEKDAYS.map(d => <div className="dow" aria-hidden="true" key={"w" + d}>{d}</div>);
  const prevDays = new Date(cal.year, cal.month, 0).getDate();
  for (let i = 0; i < first; i++) cells.push(mobile ? <div key={"b" + i} className="day other" aria-hidden="true"><span className="dn">{prevDays - first + 1 + i}</span></div> : <div key={"b" + i}></div>);
  for (let d = 1; d <= days; d++) {
    const date = prefix + "-" + pad2(d);
    cells.push(<CalendarDay key={date} date={date} day={d} col={(first + d - 1) % 7} isToday={date == today} starts={starts[date]} ends={ends[date]} cal={cal} mobile={mobile} />);
  }
  if (mobile) for (let i = 1; (first + days + i - 1) % 7; i++) cells.push(<div key={"a" + i} className="day other" aria-hidden="true"><span className="dn">{i}</span></div>);
  return <div className="cal">{cells}</div>;
}
