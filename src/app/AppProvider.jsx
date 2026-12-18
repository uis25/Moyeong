/*
 * 여러 기능이 함께 쓰는 상태와 동작.
 * 원본은 전역 변수 + render()로 화면 전체를 다시 그렸습니다. 여기서는 그 전역 상태를 React state로 두고,
 * 원본에서 render()가 불리던 순서(상태 변경 → 화면 반영 → 스크롤/포커스)를 flushSync로 똑같이 맞춥니다.
 */
import { useLayoutEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { AppContext } from "./AppContext";
import { EMPTY_CONDITIONS, PAGE_SIZE } from "../constants/conditions";
import { status } from "../utils/policyStatus";
import { toProfile, hasProfile } from "../utils/eligibility";
import { buildQuery } from "../utils/search";
import { buildPolicyList } from "../utils/policyList";
import { saveConditions } from "../services/conditionsService";
import { saveFavorite, removeFavorite } from "../services/favoritesService";
import { saveDocumentCheck } from "../services/documentsService";
import { saveRecord, removeRecord } from "../services/recordsService";
import { addRecent, removeRecent, clearRecent } from "../services/recentService";
import { loadClosedGuides, saveClosedGuides } from "../services/guideService";
import { isMobileNow } from "../hooks/useMobile";

export default function AppProvider({ initial, children }) {
  const { policies, sources, userId } = initial;
  const [conditions, setConditions] = useState(initial.conditions);
  const [favorites, setFavorites] = useState(initial.favorites);
  const [documents, setDocuments] = useState(initial.documents);
  const [records, setRecords] = useState(initial.records);
  const [recent, setRecent] = useState(initial.recent);  // 최근 본 정책 id (마이페이지)
  const [view, setView] = useState("home");             // home · list · cal · fav · rec · my
  const [openId, setOpenId] = useState(null);           // 상세를 펼친 정책 id
  const [page, setPage] = useState(1);
  const [jump, setJump] = useState(false);              // 다음 렌더에서 펼친 정책이 있는 쪽으로 이동
  const [queryInput, setQueryInput] = useState("");     // 검색창에 입력 중인 글자
  const [query, setQuery] = useState("");               // 확정된 검색어 (Enter·버튼)
  const [sort, setSort] = useState("fit");
  const [hideMismatch, setHideMismatch] = useState(() => hasProfile(initial.conditions));
  const [hideClosed, setHideClosed] = useState(false);
  const [condOpen, setCondOpen] = useState(false);     // 모바일: 내 조건 시트를 열었는지 (docs/differences.md 48번)
  const [closedGuides, setClosedGuides] = useState(loadClosedGuides); // 넓은 화면: 이용 가이드를 닫은 화면 (이 기기에 저장)
  const [mobileGuides, setMobileGuides] = useState([]);              // 모바일: 이용 가이드를 연 화면 (처음엔 모두 닫힘, 저장하지 않음)

  // 스크롤·포커스 이동 대상
  const refs = {
    bar: useRef(null), topPanel: useRef(null), srcs: useRef(null), age: useRef(null), q: useRef(null), cats: useRef(null), sts: useRef(null),
    cards: useRef({}), openButtons: useRef({}),
  };

  /* ---- 목록 계산 ---- */
  const { QX, QRE } = buildQuery(query);
  const list = buildPolicyList(policies, { profile: toProfile(conditions), conditions, QX, hide: hideMismatch, hideEnd: hideClosed, sort });
  // 쪽 번호 보정: 원본처럼 보정된 값을 그대로 유지합니다 (렌더 중 setState 패턴)
  let currentPage = page;
  if (jump && openId) { const i = list.findIndex(x => x.p.id == openId); if (i >= 0) currentPage = Math.floor(i / PAGE_SIZE) + 1 }
  const totalPages = Math.max(1, Math.ceil(list.length / PAGE_SIZE));
  if (currentPage > totalPages) currentPage = totalPages; if (currentPage < 1) currentPage = 1;
  if (currentPage !== page) setPage(currentPage);
  if (jump && openId) setJump(false);
  const statuses = policies.map(status);

  /* ---- 화면 전환 ---- */
  useLayoutEffect(() => { document.body.dataset.view = view }, [view]);
  useLayoutEffect(() => { window.scrollTo({ top: 0 }) }, []);
  /** 화면 전환: 상태를 즉시 반영한 뒤, 목록이 아니면 맨 위로 (원본 setView와 같은 순서) */
  function goView(v, extra) {
    flushSync(() => { setView(v); extra && extra() });
    if (v != "list") window.scrollTo({ top: 0 });
  }
  const scrollToListTop = () => { if (refs.bar.current) refs.bar.current.scrollIntoView({ behavior: "smooth", block: "start" }) };
  const scrollTo = (el, focus) => { el.scrollIntoView({ behavior: "smooth" }); if (focus) focus.focus({ preventScroll: true }) };

  /* ---- 검색 ---- */
  /** 검색어 확정 (Enter·검색 버튼·자동완성 선택) */
  function search(value) {
    flushSync(() => { setQueryInput(value); setQuery(value.trim()); setPage(1); if (view != "list") setView("list") });
    scrollToListTop();
  }
  /** 검색창 입력 (확정 전). 다 지우면 확정된 검색어도 지움 */
  function changeQueryInput(v) { setQueryInput(v); if (!v.trim() && query) setQuery(""); setPage(1) }
  async function clearQuery() { setPage(1); setQueryInput(""); setQuery(""); await saveConditions(conditions) }

  /* ---- 내 조건 ---- */
  async function updateConditions(next, { syncHide = false } = {}) {
    setPage(1); setConditions(next); if (syncHide) setHideMismatch(hasProfile(next));
    await saveConditions(next);
  }
  const changeCondition = (field, value) => updateConditions({ ...conditions, [field]: value }, { syncHide: true });
  const toggleFilter = (key, v) => { const a = conditions[key]; return updateConditions({ ...conditions, [key]: a.includes(v) ? a.filter(i => i != v) : [...a, v] }) };
  async function resetAll() {
    const next = { ...EMPTY_CONDITIONS, cats: [], sts: [] };
    setPage(1); setConditions(next); setQueryInput(""); setQuery(""); setHideMismatch(false);
    await saveConditions(next);
  }

  /* ---- 목록 보기 옵션 ---- */
  const changeSort = v => { setSort(v); setPage(1) };
  const changeHideMismatch = v => { setHideMismatch(v); setPage(1) };
  const changeHideClosed = v => { setHideClosed(v); setPage(1) };
  function changePage(n) { flushSync(() => { setPage(n) }); scrollToListTop() }

  /* ---- 정책별 저장 데이터 ---- */
  /** 카드 머리가 상단 메뉴 뒤(화면 위)로 지나가 있으면 카드 머리가 메뉴 바로 아래에 오도록 스크롤 */
  function keepCardTopVisible(id) {
    const card = refs.cards.current[id]; if (!card) return;
    const navH = document.querySelector("nav")?.getBoundingClientRect().height || 0, top = card.getBoundingClientRect().top;
    if (top < navH) window.scrollBy({ top: top - navH - 12, behavior: "instant" });
  }
  /**
   * 자세히 보기 ↔ 접기. 다른 카드가 열려 있던 채로 새 카드를 펼치면 위 카드가 접히며 내용이 당겨지므로,
   * 누른 카드가 누르기 전과 같은 화면 위치에 그대로 있도록 같은 순간에 스크롤을 되돌림 (docs/differences.md 34번)
   */
  async function toggleOpen(id) {
    const prev = openId, card = refs.cards.current[id];
    const before = prev && prev != id && card ? card.getBoundingClientRect().top : null;
    flushSync(() => setOpenId(o => o == id ? null : id));
    if (before != null) {
      const shift = card.getBoundingClientRect().top - before;
      if (shift) window.scrollBy({ top: shift, behavior: "instant" });
    }
    if (prev != id) await viewed(id);
    await saveConditions(conditions);
  }
  /* ---- 최근 본 정책 (마이페이지, docs/differences.md 39번) ---- */
  /** 상세를 연 정책을 최근 본 정책 맨 앞에 */
  async function viewed(id) { setRecent(await addRecent(id)) }
  async function removeRecentPolicy(id) { setRecent(await removeRecent(id)) }
  async function clearRecentPolicies() { setRecent(await clearRecent()) }
  async function toggleFavorite(id) {
    const on = favorites.includes(id);
    setFavorites(on ? favorites.filter(x => x != id) : [...favorites, id]);
    await (on ? removeFavorite(id) : saveFavorite(id)); await saveConditions(conditions);
  }
  /** 같은 상태를 다시 누르면 기록 삭제 */
  async function toggleRecord(id, value) {
    const remove = records[id] == value, next = { ...records };
    if (remove) delete next[id]; else next[id] = value;
    setRecords(next);
    await (remove ? removeRecord(id) : saveRecord(id, value));
  }
  async function toggleDocument(id, index, checked) {
    setDocuments(d => ({ ...d, [id + ":" + index]: checked }));
    await saveDocumentCheck(id, index, checked);
  }

  /* ---- 화면 이동 ---- */
  /** 홈 '나에게 맞는 정책 모아보기' 버튼 */
  function heroCta() { goView("list", () => { setSort("fit"); setPage(1) }); window.scrollTo({ top: 0, behavior: "smooth" }) }
  /** 상단 숫자(모집 중·마감 임박) · 홈 '전체 정책 모아보기': 목록으로 가서 정렬 변경 */
  function sortGo(v) {
    flushSync(() => { if (view != "list") setView("list"); if (v) setSort(v); setPage(1) });
    scrollToListTop();
  }
  /** 내 조건 설정으로 이동 (모바일은 목록 위에 내 조건 시트를 엶) */
  function goConditions() {
    if (isMobileNow()) { if (view != "list") goView("list"); setCondOpen(true); return }
    if (view != "list") goView("list"); scrollTo(refs.topPanel.current, refs.age.current);
  }
  /** 모바일 정책 상세 화면 닫기 (목록은 보던 자리 그대로) */
  function closeDetail() { flushSync(() => setOpenId(null)) }
  /** 이용 가이드 닫기·다시 열기. 넓은 화면은 닫은 상태를 화면마다 이 기기에 저장, 모바일은 처음엔 닫혀 있고 '이용 가이드' 버튼으로 엶 */
  function toggleGuide(close) {
    if (isMobileNow()) { setMobileGuides(g => close ? g.filter(v => v != view) : [...g.filter(v => v != view), view]); return }
    const next = close ? [...closedGuides.filter(v => v != view), view] : closedGuides.filter(v => v != view);
    setClosedGuides(next); saveClosedGuides(next);
  }
  /** 홈 메뉴·상단 숫자에서 이동 (cond·srcs는 목록의 해당 영역으로) */
  function goTarget(g) {
    if (g == "cond") goConditions();
    else if (g == "srcs") { goView("list"); scrollTo(refs.srcs.current, null) }
    else goView(g);
  }
  /** 정책명을 누르면 목록으로 가서 필터를 풀고 해당 카드를 펼침 */
  async function openPolicy(id) {
    const next = { ...conditions, cats: [], sts: [] };
    goView("list", () => { setOpenId(id); setJump(true); setConditions(next); setQueryInput(""); setQuery(""); setHideMismatch(false); setHideClosed(false) });
    const card = refs.cards.current[id];
    if (card) { card.scrollIntoView({ behavior: "smooth", block: "start" }); const b = refs.openButtons.current[id]; if (b) b.focus({ preventScroll: true }) }
    await viewed(id);
    await saveConditions(next);
  }
  const value = {
    policies, sources, userId, initialReviews: initial.reviews, conditions, favorites, documents, records, recent, view, openId, queryInput, query, sort, hideMismatch, hideClosed, condOpen, closedGuides, mobileGuides,
    QX, QRE, list, page: currentPage, totalPages, statuses, refs,
    goView, scrollToListTop, search, changeQueryInput, clearQuery,
    changeCondition, toggleFilter, resetAll, changeSort, changeHideMismatch, changeHideClosed, changePage,
    toggleOpen, keepCardTopVisible, toggleFavorite, toggleRecord, toggleDocument, removeRecentPolicy, clearRecentPolicies,
    heroCta, sortGo, goConditions, goTarget, openPolicy, setCondOpen, closeDetail, toggleGuide,
  };
  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}
