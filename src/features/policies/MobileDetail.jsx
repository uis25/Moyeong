// 모바일 정책 상세: 카드를 펼치는 대신 화면 전체를 덮는 상세 화면 (docs/differences.md 48번). 스타일: styles/mobile.css
// 왼쪽 위 ‹ 로 목록에 돌아가면 보던 자리 그대로. 휴대폰 뒤로 가기 버튼으로도 닫힘 (방문 기록에 한 칸 추가)
// 아래 고정 막대: ☆ 관심 + 공식 신청 페이지(없으면 공식 공고문)
import { useEffect, useRef } from "react";
import Badge, { STATUS_VARIANT } from "../../components/Badge";
import Button from "../../components/Button";
import DocChecklist from "./DocChecklist";
import ConditionCompare from "./ConditionCompare";
import ReviewSection from "../reviews/ReviewSection";
import RecordChips from "../records/RecordChips";
import { agencyLabel } from "../../constants/agencies";
import { EMPTY_MESSAGES } from "../../constants/messages";
import { dday, periodText } from "../../utils/policyStatus";
import { highlight } from "../../utils/text";
import { useApp } from "../../app/AppContext";

function OfficialLink({ url, label, variant }) {
  return url
    ? <Button as="a" variant={variant} href={url} target="_blank" rel="noopener">{`${label} ↗`}</Button>
    : <Button as="a" variant={variant} aria-disabled="true" style={{ opacity: "var(--opacity-disabled)", pointerEvents: "none" }}>{`${label} ↗`}</Button>;
}

export default function MobileDetail({ reviews }) {
  const { view, openId, list, favorites, QRE, refs, toggleFavorite, closeDetail } = useApp();
  const item = view == "list" && openId ? list.find(x => x.p.id == openId) : null;
  const id = item?.p.id, backRef = useRef(null), bodyRef = useRef(null);

  // 열 때: 방문 기록에 한 칸 추가(뒤로 가기로 닫히게) · 뒤 화면 스크롤 막기 · ‹ 버튼으로 포커스
  // 닫을 때: 보던 카드의 '자세히 보기'로 포커스
  useEffect(() => {
    if (!id) return;
    if (history.state?.mdetail != id) history.pushState({ ...history.state, mdetail: id }, "");
    document.documentElement.classList.add("navlock");
    bodyRef.current?.scrollTo(0, 0);
    backRef.current?.focus({ preventScroll: true });
    const onPop = () => closeDetail();
    window.addEventListener("popstate", onPop);
    return () => {
      window.removeEventListener("popstate", onPop);
      document.documentElement.classList.remove("navlock");
      refs.openButtons.current[id]?.focus({ preventScroll: true });
    };
  }, [id]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!item) return null;
  const { p, st } = item, isFav = favorites.includes(p.id);
  const d = p.applicationEnd ? dday(p) : null;
  const dl = st == "마감" || st == "접수 예정" || st == "확인 필요" ? "" : d == 0 ? "D-day" : d != null ? "D-" + d : "";
  const back = () => { if (history.state?.mdetail == id) history.back(); else closeDetail() };

  return <div className="mdetail" role="dialog" aria-modal="true" aria-labelledby="md-t">
    <header className="mdhead">
      <button type="button" className="mdback" aria-label="목록으로" ref={backRef} onClick={back}><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg></button>
      <span>정책 상세</span>
    </header>
    <div className="mdbody" ref={bodyRef}>
      <section className="mdsec mdtop">
        <div><Badge variant={STATUS_VARIANT[st]}>{dl ? `${st} ${dl}` : st}</Badge><Badge variant="org">{agencyLabel(p.organization)}</Badge></div>
        <h1 id="md-t">{highlight(p.title, QRE)}</h1>
        <p className="meta">{p.organization}{p.eligibleFarmerTypes.length > 0 && ` · ${p.eligibleFarmerTypes.join(", ")}`}<br />{`신청 ${periodText(p)} · ${p.supportType.join("/")}`}</p>
        <p className="mdsum">{p.description ? highlight(p.description, QRE) : EMPTY_MESSAGES.summary}</p>
      </section>
      <section className="mdsec">
        <h2>내 조건과 비교 <span className="meta">(참고용)</span></h2>
        <ConditionCompare item={item} />
        <p className="note">이 비교는 공식 자격 심사가 아니며, 다른 필수 자격이 있을 수 있습니다.</p>
      </section>
      <section className="mdsec">
        <h2>준비 서류 체크리스트</h2>
        <DocChecklist policy={p} />
      </section>
      <section className="mdsec"><ReviewSection policy={p} reviews={reviews} /></section>
      <section className="mdsec">
        <h2>신청 기록</h2>
        <div className="chips" role="group" aria-label="신청 기록"><RecordChips policyId={p.id} /></div>
      </section>
      <section className="mdsec">
        <h2>참고 링크</h2>
        <div className="links">
          <OfficialLink url={p.applicationUrl} label="공식 신청 페이지" variant={p.applicationUrl ? "primary" : "soft"} />
          <OfficialLink url={p.officialNoticeUrl} label="공식 공고문" variant="soft" />
        </div>
        {(p.references || []).length ? <ul className="refs">{p.references.map((r, i) => <li key={i}><a href={r.url} target="_blank" rel="noopener noreferrer">{`${r.label} ↗`}</a></li>)}</ul> : null}
        <p className="note">{`출처: ${p.sourceName} · 확인일 ${p.lastVerifiedAt || "미확인"}`}</p>
      </section>
    </div>
    <div className="mdfoot">
      <button type="button" className="mdfav" aria-pressed={isFav} aria-label={`관심 정책 ${isFav ? "해제" : "등록"}`} onClick={() => toggleFavorite(p.id)}>{isFav ? "★ 관심" : "☆ 관심"}</button>
      {p.applicationUrl || p.officialNoticeUrl
        ? <a className="mdgo" href={p.applicationUrl || p.officialNoticeUrl} target="_blank" rel="noopener noreferrer">{`${p.applicationUrl ? "공식 신청 페이지" : "공식 공고문"} ↗`}</a>
        : <span className="mdgo off">공식 링크 없음</span>}
    </div>
  </div>;
}
