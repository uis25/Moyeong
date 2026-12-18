// 정책 카드 (모집 상태 배지 · 제목 · 기관 · 자세히 보기 · 공식 링크 · 관심 버튼, 펼치면 아래에도 접기 버튼)
// 원본과 다른 점: 자격 판정 배지 없음, 상태별 배지 색 구분, 공식 링크가 없으면 "공식 공고문" 버튼을 흐리게 표시, 신청 기간이 빠지면 "?" 대신 안내 문구 (docs/differences.md)
import Badge, { STATUS_VARIANT } from "../../components/Badge";
import Button from "../../components/Button";
import SearchSnippet from "./SearchSnippet";
import { agencyLabel } from "../../constants/agencies";
import PolicyDetail from "./PolicyDetail";
import { dday, periodText } from "../../utils/policyStatus";
import { mix, highlight, highlightParts } from "../../utils/text";
import useMobile from "../../hooks/useMobile";
import { useApp } from "../../app/AppContext";

export default function PolicyCard({ item, reviews }) {
  const { openId, favorites, QRE, refs, toggleOpen, keepCardTopVisible, toggleFavorite } = useApp();
  const { p, e, st } = item;
  const isOpen = openId == p.id, isFav = favorites.includes(p.id);
  const d = p.applicationEnd ? dday(p) : null;
  const dl = st == "마감" || st == "접수 예정" || st == "확인 필요" ? "" : d == 0 ? "D-day" : d != null ? "D-" + d : "";
  const officialUrl = p.applicationUrl || p.officialNoticeUrl;
  const mobile = useMobile();

  /** 아래 접기: 접은 뒤 카드 머리가 화면 위로 지나가 있으면 카드 머리로 돌아오고, 포커스는 위쪽 '자세히 보기'로 */
  function foldFromBottom() {
    toggleOpen(p.id); // 화면 반영까지 끝난 뒤 돌아옴 (flushSync)
    keepCardTopVisible(p.id);
    refs.openButtons.current[p.id]?.focus({ preventScroll: true });
  }

  // 모바일: ☆를 오른쪽 위 별 아이콘으로, D-day는 오른쪽 아래로. 자세히 보기는 카드를 펼치는 대신 상세 화면을 엶 (MobileDetail, docs/differences.md 48번)
  if (mobile) return <article className={`card mcard${e.overall == "no" ? " dim" : ""}`} id={`card-${p.id}`} ref={el => { refs.cards.current[p.id] = el }}>
    <button type="button" className="mstar" aria-pressed={isFav} aria-label={`관심 정책 ${isFav ? "해제" : "등록"}`} onClick={() => toggleFavorite(p.id)}>
      <svg width="24" height="24" viewBox="0 0 24 24" fill={isFav ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden="true"><path d="M12 3l2.8 5.7 6.2.9-4.5 4.4 1 6.2L12 17.3l-5.5 2.9 1-6.2L3 9.6l6.2-.9z" /></svg>
    </button>
    <div className="mbadges"><Badge variant={STATUS_VARIANT[st]}>{st}</Badge><Badge variant="org">{agencyLabel(p.organization)}</Badge></div>
    <h3>{highlight(p.title, QRE)}</h3>
    <div className="meta">{mix(highlightParts(p.organization, QRE), p.eligibleFarmerTypes.length > 0 && ` · ${p.eligibleFarmerTypes.join(", ")}`)}<br />{mix(`신청 ${periodText(p)} · `, highlightParts(p.supportType.join("/"), QRE))}</div>
    <SearchSnippet policy={p} QRE={QRE} />
    <div className="cact">
      <Button className="ctoggle" aria-haspopup="dialog" ref={el => { refs.openButtons.current[p.id] = el }} onClick={() => toggleOpen(p.id)}>자세히 보기</Button>
      {officialUrl
        ? <Button as="a" variant="soft" href={officialUrl} target="_blank" rel="noopener noreferrer">{`${p.applicationUrl ? "공식 신청 페이지" : "공식 공고문"} ↗`}</Button>
        : <Button as="a" variant="soft" aria-disabled="true" style={{ opacity: "var(--opacity-disabled)", pointerEvents: "none" }}>공식 공고문 ↗</Button>}
      {dl ? <strong className={`mdd${st == "마감 임박" ? " soon" : ""}`}>{dl}</strong> : !p.applicationEnd && st != "마감" ? <span className="mdd none">기간 미정</span> : null}
    </div>
  </article>;

  // 펼친 카드는 진한 초록 테두리로 구분 (흐림은 조건 불일치 표시로만, docs/differences.md 42번)
  return <article className={`card${e.overall == "no" ? " dim" : ""}${isOpen ? " open" : ""}`} id={`card-${p.id}`} ref={el => { refs.cards.current[p.id] = el }}>
    <div className="top">
      <div>
        <Badge variant={STATUS_VARIANT[st]}>{`${st} ${dl}`}</Badge><Badge variant="org">{agencyLabel(p.organization)}</Badge>
        <h3>{highlight(p.title, QRE)}</h3>
        <div className="meta">{mix(highlightParts(p.organization, QRE), p.eligibleFarmerTypes.length > 0 && ` · ${p.eligibleFarmerTypes.join(", ")}`)}<br />{mix(`신청 ${periodText(p)} · `, highlightParts(p.supportType.join("/"), QRE))}</div>
        <SearchSnippet policy={p} QRE={QRE} />
      </div>
    </div>
    <div className="cact">
      {/* 두 글자를 같은 칸에 겹쳐 두고 하나만 보이게 → 눌러도 버튼 너비가 그대로 (옆 버튼이 밀리지 않음) */}
      <Button className="ctoggle" aria-expanded={isOpen} ref={el => { refs.openButtons.current[p.id] = el }} onClick={() => toggleOpen(p.id)}>
        <span className={isOpen ? "off" : undefined}>자세히 보기<span aria-hidden="true"> ▾</span></span><span className={isOpen ? undefined : "off"}>접기<span aria-hidden="true"> ▴</span></span>
      </Button>
      {officialUrl
        ? <Button as="a" variant="soft" href={officialUrl} target="_blank" rel="noopener noreferrer">{`${p.applicationUrl ? "공식 신청 페이지" : "공식 공고문"} ↗`}</Button>
        : <Button as="a" variant="soft" aria-disabled="true" style={{ opacity: "var(--opacity-disabled)", pointerEvents: "none" }}>공식 공고문 ↗</Button>}
      <Button variant="outline" aria-pressed={isFav} aria-label={`관심 정책 ${isFav ? "해제" : "등록"}`} onClick={() => toggleFavorite(p.id)}>{isFav ? "★ 관심" : "☆ 관심"}</Button>
    </div>
    {isOpen ? <PolicyDetail item={item} reviews={reviews} onFold={foldFromBottom} /> : null}
  </article>;
}
