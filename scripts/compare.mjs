// 원본(original/original/index.html)과 React 앱을 같은 조작으로 비교하는 스크립트
// 사용법: npm run compare            → 전체 시나리오
//         npm run compare -- mobile  → 한 묶음만 (desktop, desktop-full, dark, tablet, mobile, mobile-full)
// 단계마다 스크린샷 픽셀 · 보이는 모든 요소의 계산된 스타일 · 화면 텍스트 · 스크롤 위치 · localStorage 를 비교하고,
// 다른 단계가 있으면 compare-results/ 에 원본/React/차이 이미지를 저장합니다.
import { chromium } from "playwright";
import { createServer, loadEnv } from "vite";
import { createClient } from "@supabase/supabase-js";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { PNG } from "pngjs";
import pixelmatch from "pixelmatch";
import { PAGE_HEADINGS, PAGE_GUIDES } from "../src/constants/navigation.js";
import { rowToPolicy } from "../src/services/policyMapping.js";
const SAMPLE_REVIEWS = JSON.parse(fs.readFileSync(new URL("../src/constants/sampleReviews.json", import.meta.url), "utf8"));

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT = path.join(ROOT, "compare-results");
fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT);

// 비교용 Vite 개발 서버를 직접 띄움 (원본 HTML도 같은 서버에서 제공)
const server = await createServer({ root: ROOT, logLevel: "error", server: { port: 0 } });
await server.listen();
const BASE = server.resolvedUrls.local[0].replace(/\/$/, "");
const URLS = { orig: BASE + "/original/original/index.html", react: BASE + "/" };
const settle = (p, ms = 900) => p.waitForTimeout(ms);
const FIXED_TODAY = new Date("2026-11-20T10:00:00+09:00"); // 비교할 때의 '오늘' (원본·React 같은 날)
// 원본에서 의도적으로 바꾼 부분(docs/differences.md)은 원본 쪽에 같은 변경을 CSS로 적용한 뒤 비교
const ORIGINAL_OVERRIDES = [
  ".upcoming{background:var(--g2);color:var(--g);opacity:.45}", // 접수 예정 배지 (흐린 초록)
  ".ex{overflow-wrap:anywhere}", // 자세히 보기: 띄어쓰기 없는 긴 글자도 줄바꿈 (차이 27번)
  "body{word-break:keep-all;overflow-wrap:break-word}", // 어절 단위 줄바꿈 (차이 33번)
  ".cfold{margin-top:var(--space-16)}.cfold .btn{width:100%}", // 상세 맨 아래 접기 버튼 (차이 32번)
  "#navfav{display:none!important}", // 메뉴의 '관심 정책' 항목 숨김 (오른쪽 위 숫자로만 이동, 차이 36번)
  ".ctoggle{display:inline-grid;place-items:center}.ctoggle>span{grid-area:1/1}.ctoggle>.off{visibility:hidden}", // 자세히 보기 ↔ 접기 너비 고정 (차이 32번)
  ".badge.org{background:var(--blue-50);color:var(--blue-800)}@media(prefers-color-scheme:dark){:root:not([data-theme=light]) .badge.org{background:var(--color-dark-blue-bg);color:var(--blue-300)}}", // 기관 배지 (차이 43번)
  ".pager button[aria-current=page]{background:none;color:var(--color-primary);font-weight:700}.pager button[data-page]:not(:first-child):not(:last-child):not([aria-current]){color:var(--color-text-sub)}", // 지금 페이지 번호: 초록 굵은 글자, 다른 번호는 회색 (차이 45번)
  ".calleg{gap:8px}.calleg .cnt{font-size:14px;line-height:20px;padding:2px 10px}", // 달력 범례 (차이 46번)
  "@media(min-width:721px){nav .w{height:64px;gap:32px}nav a.brand{margin-right:8px}}", // 넓은 화면 메뉴바 간격 (차이 47번)
  ".card.open{border-color:var(--color-primary);box-shadow:0 0 0 1px var(--color-primary)}", // 펼친 카드 진한 초록 테두리 (차이 42번)
  // 글꼴 출처 차이(차이 3번): Google Fonts와 npm 패키지의 글꼴 파일이 ◉ 기호를 몇 픽셀 다르게 그림 → 원본 쪽 ◉도 React와 같은 파일로
  // (같은 글꼴 이름·범위가 겹치면 나중에 정의한 @font-face가 먼저 쓰임)
  ...[400, 500, 700, 800].map(w => `@font-face{font-family:"Noto Sans KR";font-weight:${w};font-style:normal;unicode-range:U+25C9;src:url(/node_modules/@fontsource/noto-sans-kr/files/noto-sans-kr-96-${w}-normal.woff2) format("woff2")}`),
  // 요청으로 바꾼 디자인(화면별 제목·이용 가이드, 선택 상자, 모바일 메뉴 등)은 React의 해당 CSS 파일을 원본 쪽에도 그대로 적용
  // (원본과 CSS 변수 이름이 달라 React 토큰 파일도 함께 넣음. 변수 정의만 있어 원본의 다른 부분에는 영향 없음)
  ...["styles/tokens.css", "features/navigation/MobileMenu.css", "features/navigation/Hero.css", "features/navigation/PageGuide.css", "components/Select.css", "features/policies/ConditionsPanel.css", "features/policies/ResultBar.css", "components/FavStar.css", "features/mypage/MyPage.css", "features/policies/ConditionCompare.css", "features/policies/OfficialSources.css"]
    .map(f => fs.readFileSync(path.join(ROOT, "src", f), "utf8")),
].join("\n");
// 원본이 카드 HTML을 만드는 card() 함수를 감싸서 같은 변경을 적용 (요소 자체를 빼서 React와 같은 DOM으로 만듦)
// 정책 데이터는 원본 이후 갱신될 수 있으므로, 원본 쪽 데이터(P)도 현재 policies.json으로 맞춘 뒤 비교 (코드 동작만 비교)
// 원본은 글자를 HTML로 그대로 끼워 넣어 원문의 "<P. 26>" 같은 표기가 태그로 읽혀 사라짐 → 원본 쪽 데이터만 < > 를 기호로 바꿔 비교 (React는 원래 기호 그대로 표시)
const escTags = v => typeof v == "string" ? v.replace(/</g, "&lt;").replace(/>/g, "&gt;") : Array.isArray(v) ? v.map(escTags) : v;
// 정책 데이터는 React 앱과 같은 곳(Supabase policies 테이블)에서 읽음
const env = loadEnv("development", ROOT, "VITE_");
const { data: policyRows, error: policyError } = await createClient(env.VITE_SUPABASE_URL, env.VITE_SUPABASE_PUBLISHABLE_KEY)
  .from("policies").select("*").order("sort_order");
if (policyError) throw policyError;
const POLICIES = policyRows.map(rowToPolicy)
  .map(p => Object.fromEntries(Object.entries(p).map(([k, v]) => [k, ["description", "details", "eligibilityDetails", "requiredDocuments"].includes(k) ? escTags(v) : v])));
const ORIGINAL_SCRIPT = async ({ policies, headings, guides, samples }) => {
  // 시연용 예시 후기(차이 31번): 원본 메모리 후기 목록 앞에 넣고, localStorage에는 저장되지 않게 (React와 같은 동작)
  const lsSet = ls.set;
  ls.set = (k, v) => lsSet(k, k == "bmy_rv" && Array.isArray(v) ? v.filter(r => !String(r.authorId).startsWith("sample-")) : v);
  UR.unshift(...samples);
  // 카드 위치 맞춤 (React와 같은 동작). 원본 클릭 처리(document)보다 먼저 이전 상태를 기억하고(capture), 다시 그린 뒤(window bubble) 맞춤
  // - 다른 카드가 열린 채 새 카드를 펼치면: 누른 카드가 누르기 전 화면 위치에 그대로 (차이 34번)
  // - 아래 접기: 카드 머리가 메뉴 뒤로 지나가 있으면 카드 머리로 (차이 32번)
  // 신청 기록 화면의 진행 상태 칩: 이미 선택된 칩을 다시 눌러도 기록이 지워지지 않게 원본 클릭 처리를 막음 (차이 35번)
  document.addEventListener("click", e => { if (e.target.closest("#sideview .chip[data-rec][aria-pressed=true]")) e.stopPropagation() }, true);
  let prevOpen = null, prevTop = null;
  document.addEventListener("click", e => {
    const b = e.target.closest("[data-open]"); if (!b) return;
    prevOpen = open; prevTop = document.getElementById("card-" + b.dataset.open).getBoundingClientRect().top;
  }, true);
  // 최근 본 정책 (차이 39번): 원본 클릭 처리가 끝난 뒤, 상세를 열었거나(data-open) 정책명으로 이동했으면(data-cal) 맨 앞에 기록
  const recentGet = () => { try { const v = JSON.parse(localStorage.getItem("bmy_recent")); return Array.isArray(v) ? v : [] } catch (e) { return [] } };
  const recentSet = v => localStorage.setItem("bmy_recent", JSON.stringify(v));
  window.addEventListener("click", e => {
    const b = e.target.closest("[data-open],[data-cal]"); if (!b) return;
    const id = b.dataset.open || b.dataset.cal;
    if (b.dataset.cal || open == id) recentSet([id, ...recentGet().filter(x => x != id)].slice(0, 10));
  });
  window.addEventListener("click", e => {
    const b = e.target.closest("[data-open]"); if (!b) return;
    const id = b.dataset.open, card = document.getElementById("card-" + id); if (!card) return;
    const top = card.getBoundingClientRect().top;
    if (b.closest(".cfold")) { const navH = document.querySelector("nav").getBoundingClientRect().height; if (top < navH) window.scrollBy({ top: top - navH - 12, behavior: "instant" }) }
    else if (prevOpen && prevOpen != id && open == id && top != prevTop) window.scrollBy({ top: top - prevTop, behavior: "instant" });
  });
  // 날짜 문자열을 현지 0시로 읽도록 원본 status·dday도 같이 고침 (시작일 당일 = 모집 중, 차이 29번)
  const localDay = s => { const [y, m, d] = s.split("-"); return new Date(+y, m - 1, +d) };
  window.dday = p => Math.round((localDay(p.applicationEnd) - TODAY) / 864e5);
  window.status = p => { const s = p.applicationStart && localDay(p.applicationStart), e = p.applicationEnd && localDay(p.applicationEnd); if (!e) return "확인 필요"; if (s && TODAY < s) return "접수 예정"; if (TODAY > e) return "마감"; return dday(p) <= 7 ? "마감 임박" : "모집 중" };
  P.splice(0, P.length, ...policies); // 원본 스크립트의 최상위 const P (배열 내용만 교체)
  STS.splice(STS.indexOf("확인 필요"), 1); // 모집 상태 필터 칩에서 "확인 필요" 제거
  const card = window.card;
  const ARROW = a => `<span aria-hidden="true"> ${a}</span>`; // 자세히 보기 ▾ · 접기 ▴ (차이 37번)
  window.card = x => card(x)
    // 내 조건과 비교: [조건 | 공고 내용(원문) | 내 조건 | 배지] 표 (차이 40번)
    .replace(/<table class="cmp">[\s\S]*?<\/table>/, () => {
      const T = x.p.conditionTexts || {}, K = ["age", "region", "exp", "biz"], EXP = ["영농 준비 중", "3년 이하", "3년 초과~5년 미만", "5년 이상~10년 미만", "10년 이상"];
      const mine = k => k == "age" ? (S.age !== "" ? `${S.age}년생` : null) : k == "region" ? S.region || null : k == "exp" ? (S.exp !== "" ? EXP[+S.exp] : null) : S.biz === "1" ? "등록함" : S.biz === "0" ? "등록 안 함" : null;
      return '<table class="cmp cmp4"><thead><tr><th scope="col">조건</th><th scope="col">공고 내용</th><th scope="col">내 조건</th><th scope="col">비교</th></tr></thead><tbody>'
        + x.e.checks.map((c, i) => { const n = T[K[i]] || [], m = mine(K[i]); return `<tr><th scope="row">${c[0]}</th><td data-label="공고 내용">${n.length ? n.map(t => `<div>${t}</div>`).join("") : '<span class="meta">공고에 명시 없음</span>'}</td><td data-label="내 조건">${m ?? '<span class="meta">입력 안 함</span>'}${c[2] ? `<div class="meta">${c[2]}</div>` : ""}</td><td><span class="badge ${LBL[c[1]][1]}">${CL[c[1]]}</span></td></tr>` }).join("")
        + "</tbody></table>";
    })
    // 펼친 카드는 진한 초록 테두리 (차이 42번)
    .replace(/^<article class="card ([^"]*)"/, (m, c) => `<article class="card ${c}${open == x.p.id ? " open" : ""}"`)
    // 정책 카드: 자격 판정 배지(첫 번째 배지) 제거
    .replace(/(<div class="top"><div>)<span class="badge [^"]*">[^<]*<\/span>/, "$1")
    // 모집 상태 배지 색: 모집 중 초록 · 마감 임박 주황(그대로) · 접수 예정 흐린 초록 · 확인 필요 노랑 · 마감 회색
    .replace(/(<div class="top"><div>)<span class="badge [^"]*">(([^ <]+(?: [^ <]+)?) [^<]*)<\/span>/, (m, head, text, st) =>
      `${head}<span class="badge ${{ "모집 중": "ok", "마감 임박": "dd", "접수 예정": "upcoming", "확인 필요": "chk", "마감": "gr" }[st] || "gr"}">${text}</span>`)
    // 기관 배지: 모집 상태 배지 뒤 (차이 43번)
    .replace(/(<div class="top"><div><span class="badge [^"]*">[^<]*<\/span>)/, (m, h) => `${h}<span class="badge org">${window.__agencyLabel(x.p.organization)}</span>`)
    // 지원 대상이 비어 있으면 "지원 대상 명시 없음" 없이 기관 이름만 (차이 44번)
    .replace(' · 지원 대상 명시 없음<br>', "<br>")
    // 공식 링크가 없으면 "공식 링크 없음" 대신 흐린 "공식 공고문 ↗" 버튼
    .replace('<span class="btn s" aria-disabled="true" style="opacity:.45;cursor:default">공식 링크 없음</span>', '<a class="btn s" aria-disabled="true" style="opacity:.45;pointer-events:none">공식 공고문 ↗</a>')
    // 신청 기간: 날짜가 빠진 쪽은 "?" 대신 있는 정보만 문장으로 (차이 23번)
    .replace(/<br>신청 \S+ ~ \S+ · /, () => { const s = x.p.applicationStart, e = x.p.applicationEnd; return "<br>신청 " + (s && e ? `${s} ~ ${e}` : e ? `~ ${e} 마감` : s ? `${s}부터 · 마감일 공고 확인` : "기간 공고문 확인") + " · " })
    // 내 조건과 비교: 나이 조건 원문(ageText)이 있으면 숫자 범위 대신 원문 그대로
    .replace(/(<div class="note">정책 기준: 연령 )[^·]*?( · 영농경력)/, (m, a, b) => x.p.ageText ? a + x.p.ageText + b : m)
    // 자세히 보기: 요약이 비면 안내 문구 (차이 13번)
    .replace(/<div class="ex"><p style="margin:0">[\s\S]*?<\/p>/, () => '<div class="ex">' + (x.p.description ? `<p style="margin:0">${hl(x.p.description)}</p>` : '<p class="meta" style="margin:0">확인된 요약 없음. 공식 공고를 확인하십시오.</p>'))
    // 자세히 보기: "신청 대상 및 자격" 칸을 빼고 "내 조건과 비교"만 전체 폭으로 (차이 26번)
    .replace(/<div class="ex2"><div class="exc"><h4>신청 대상 및 자격<\/h4>[\s\S]*?<\/div><div class="exc">(<h4>내 조건과 비교[\s\S]*?<div class="note">정책 기준:[^<]*<\/div>)<\/div><\/div>/, "$1")
    // 예시 후기에는 "예시 후기" 배지 (차이 31번). 예시 후기는 정책마다 작성일이 서로 달라 날짜로 구분
    .replace(/(<span class="meta">(\d{4}-\d{2}-\d{2})<\/span>)(?=<div class="chips")/g, (m, span, d) =>
      samples.some(r => r.policyId == x.p.id && r.createdAt == d) ? span + ' <span class="badge gr">예시 후기</span>' : m)
    // 정책 카드 버튼 (차이 32번): '자세히 보기'는 진한 초록, 관심 버튼은 공식 링크 버튼 옆으로, 펼치면 상세 맨 아래에도 접기 버튼
    .replace(/<button class="btn s" (data-open="[^"]*" aria-expanded="(true|false)")>[^<]*<\/button>/, (m, attrs, o) =>
      `<button class="btn ctoggle" ${attrs}><span${o == "true" ? ' class="off"' : ""}>자세히 보기${ARROW("▾")}</span><span${o == "true" ? "" : ' class="off"'}>접기${ARROW("▴")}</span></button>`)
    .replace(/\s*(<button class="ic" data-fav="[^"]*"[^>]*>[^<]*<\/button>)(<\/div>\s*<div class="cact">[\s\S]*?)(<\/div>)/, "$2$1$3")
    // 판정은 공고 원문 기준이라 예전 숫자 기준 줄은 빼고 안내 문장만 (차이 41번)
    .replace(/<div class="note">정책 기준:[^<]*<\/div>/, '<div class="note">이 비교는 공식 자격 심사가 아니며, 다른 필수 자격이 있을 수 있습니다.</div>')
    .replace(/<\/div><\/article>$/, `<div class="cfold"><button class="btn s" data-open="${x.p.id}" aria-expanded="true">접기${ARROW("▴")}</button></div></div></article>`);
  // 목록 정렬: 모집 상태 순서(마감 임박·모집 중 → 접수 예정 → 확인 필요 → 마감) 추가.
  // 원본 render() 안의 정렬 부분만 바꿔 같은 이름으로 다시 정의 (render를 부르는 다른 함수들도 새 render를 씀)
  const SORT_OLD = 'L.sort((a,b)=>{const c=(a.st=="마감")-(b.st=="마감");if(c)return c;if(so=="due"){if(a.st=="마감")return end(b.p)-end(a.p);return end(a.p)-end(b.p)}if(so=="new")return(b.p.reg||"").localeCompare(a.p.reg||"");return rank[a.e.overall]-rank[b.e.overall]||(QX.length?b.qs-a.qs:0)||b.e.score-a.e.score});';
  const SORT_NEW = 'const O={"마감 임박":0,"모집 중":0,"접수 예정":1,"확인 필요":2,"마감":3};L.sort((a,b)=>{const c=(a.st=="마감")-(b.st=="마감");if(c)return c;const s=O[a.st]-O[b.st];if(so=="due"){if(s)return s;if(a.st=="마감")return end(b.p)-end(a.p);return end(a.p)-end(b.p)}if(so=="new")return s||(b.p.reg||"").localeCompare(a.p.reg||"");return rank[a.e.overall]-rank[b.e.overall]||(QX.length?b.qs-a.qs:0)||s||b.e.score-a.e.score});';
  // 원본 함수의 일부 코드만 바꿔 같은 이름으로 다시 정의 (그 함수를 부르는 다른 코드도 새 함수를 씀)
  const redefine = (name, from, to) => {
    const src = window[name].toString();
    if (!src.includes(from)) throw new Error(`원본 ${name}()에서 바꿀 코드를 찾지 못함`);
    (0, eval)(`${name} = ` + src.replace(from, to));
  };
  redefine("render", SORT_OLD, SORT_NEW);
  // 홈 '지금 확인할 정책' 배지 색을 카드와 같은 규칙으로
  redefine("renderHome", '${x.st=="마감 임박"?"dd":x.st=="모집 중"?"ok":"gr"}', '${({"모집 중":"ok","마감 임박":"dd","접수 예정":"upcoming","확인 필요":"chk","마감":"gr"})[x.st]}');
  // 후기 작성 폼 아래 저장 안내 문구, 신청 기록 아래 안내 문구 제거
  redefine("rvSection", "<div class=\"note\">${RVMODE==\"shared\"?\"후기는 이 페이지를 여는 사람들과 공유됩니다. 작성자 이름은 표시되지 않습니다. 같은 계정으로 다시 등록하면 기존 후기가 수정됩니다.\":\"공유 저장소에 연결되지 않아 후기는 이 기기(localStorage)에만 저장되고, 다른 사람에게는 보이지 않습니다. 같은 기기에서 다시 등록하면 기존 후기가 수정됩니다.\"}</div>", "");
  redefine("recBlock", '<div class="note">직접 고르는 진행 상태 (다시 누르면 기록 삭제, 이 기기에만 저장)</div>', "");
  // "이 기기에만 저장" 안내 문구 삭제: 내 조건 칸 설명, 홈 '이렇게 이용하세요' 1단계 (차이 20번)
  document.querySelector("#top-panel .phead .hint").remove();
  // 전체 초기화 버튼은 "내 조건" 제목 줄 오른쪽에 고정(조건이 없으면 자리만 남기고 숨김), 선택한 조건 태그 줄은 없앰 (차이 22번)
  {
    const r = document.createElement("button"); r.className = "ic"; r.id = "reset"; r.textContent = "전체 초기화";
    document.querySelector("#top-panel .phead").append(r); document.getElementById("tags").remove();
    redefine("render", '$("tags").innerHTML=(tg.length?`<button class="ic" id="reset">전체 초기화</button>`:"")+tg.map(t=>`<button class="tag" data-rm="${t[0]}" aria-label="${t[1]} 필터 해제">${t[1]} ✕</button>`).join("");',
      '$("reset").className=tg.length?"ic":"ic off";tg.length?$("reset").removeAttribute("aria-hidden"):$("reset").setAttribute("aria-hidden","true");');
  }
  redefine("renderHome", "<span>만 나이·영농 지역·영농경력·농업경영체 등록 여부 입력 (이 기기에만 저장)</span>", "<span>출생연도·영농 지역·영농경력·농업경영체 등록 여부 입력</span>");
  // 내 조건 판정 (차이 41번): 만 나이 → 출생연도 입력, 영농경력 구간을 공고 경계에 맞춤, 판정은 공고 원문으로 만든 규칙 기준.
  // 원본 판정 함수(evaluate)를 React와 같은 판정 모듈로 바꿈 (같은 Vite 서버에서 불러옴). 저장 형식은 그대로 (S.age 칸에 출생연도)
  {
    const elig = await import("/src/utils/eligibility.js");
    window.__evaluate = p => elig.evaluate(p, elig.toProfile({ birthYear: S.age, region: S.region, exp: S.exp, biz: S.biz }));
    (0, eval)("evaluate = function (p) { return window.__evaluate(p) }");
    const age = document.getElementById("age");
    document.querySelector('label[for="age"]').textContent = "출생연도";
    age.min = "1900"; age.max = String(new Date().getFullYear()); age.placeholder = "예: 1994";
    ["영농 준비 중", "3년 이하", "3년 초과~5년 미만", "5년 이상~10년 미만", "10년 이상"].forEach((t, i) => { document.querySelector(`#exp option[value="${i}"]`).textContent = t });
  }
  // 기관 필터 · 기관 배지 (차이 43번): 내 조건에 '기관' 칩 줄(모집 상태 다음), 목록을 주관 기관 묶음으로 거름. 저장은 bmy의 orgs 칸
  {
    const ag = await import("/src/constants/agencies.js");
    window.__agencyGroup = ag.agencyGroup; window.__agencyLabel = ag.agencyLabel; window.__ORGS = ag.AGENCY_GROUPS;
    const row = document.getElementById("sts").closest(".frow");
    row.insertAdjacentHTML("afterend", '<div class="frow"><span class="flab" id="orgs-l">기관</span><div class="chips" id="orgs" role="group" aria-labelledby="orgs-l"></div></div>');
    S.orgs = (S.orgs || []).filter(x => ag.AGENCY_GROUPS.includes(x));
    (0, eval)('save = function () { if (!S.orgs) S.orgs = []; ls.set("bmy", S) }'); // 원본 전체 초기화는 orgs 없이 S를 새로 만듦
    redefine("render", 'chips($("sts"),STS,"sts");', 'chips($("sts"),STS,"sts");if(!S.orgs)S.orgs=[];chips($("orgs"),window.__ORGS,"orgs");');
    redefine("render", 'S.sts.forEach(c=>tg.push(["sts:"+c,c]));', 'S.sts.forEach(c=>tg.push(["sts:"+c,c]));S.orgs.forEach(c=>tg.push(["orgs:"+c,c]));');
    redefine("render", '&&(!S.sts.length||S.sts.includes(x.st))', '&&(!S.sts.length||S.sts.includes(x.st))&&(!S.orgs.length||S.orgs.includes(window.__agencyGroup(x.p.organization)))');
    // 정책명으로 이동할 때 다른 필터와 같이 기관 필터도 풂
    document.addEventListener("click", e => { if (e.target.closest("[data-cal]")) S.orgs = [] }, true);
  }
  // 공식 공고 바로가기 (차이 44번): 타원 칩 대신 글자 링크 (스타일은 React의 OfficialSources.css를 그대로 씀)
  {
    const box = document.querySelector("#srcs .chips"); box.className = "srclinks";
    box.querySelectorAll("a").forEach(a => { a.removeAttribute("class"); a.removeAttribute("style"); a.textContent = a.textContent.replace(/ ↗$/, "") });
  }
  // 메뉴 안내판 없앰: 마우스를 올려도 열지 않고, 메뉴 링크의 팝업 속성도 뺌 (차이 24번)
  (0, eval)("showMega = function () {}");
  document.querySelectorAll("nav a[aria-haspopup]").forEach(a => { a.removeAttribute("aria-haspopup"); a.removeAttribute("aria-expanded") });
  // 화면별 이용 가이드: React의 PageGuide와 같은 구조를 main 맨 앞에 그림. 닫은 화면은 localStorage(bmy_guide)에 저장 (차이 24번)
  {
    const main = document.querySelector("main.w"), box = document.createElement("div");
    box.style.display = "contents"; main.prepend(box);
    const esc = t => t.replace(/&/g, "&amp;").replace(/</g, "&lt;");
    const rich = parts => parts.map(x => typeof x == "string" ? esc(x) : `<b${x[1] ? ` class="g${x[1]}"` : ""}>${esc(x[0])}</b>`).join("");
    const load = () => { try { const v = JSON.parse(localStorage.getItem("bmy_guide")); return Array.isArray(v) ? v : [] } catch (e) { return [] } };
    let cur = "home";
    window.__guide = (v, focus) => {
      cur = v; const g = guides[v], closed = load().includes(v);
      box.innerHTML = !g ? "" : closed ? '<div class="guideopen"><button type="button" class="lnk">이용 가이드</button></div>'
        : `<section class="guide" aria-labelledby="guide-h"><div class="ghead"><h2 id="guide-h">${esc(g.title)}</h2><button type="button" class="gclose">가이드 닫기<span aria-hidden="true">✕</span></button></div>`
          + (g.flow ? `<ol class="gflow">${g.flow.map(x => `<li><span>${esc(x)}</span></li>`).join("")}</ol><p class="gtext">${rich(g.text)}</p>`
            : `<ol class="gsteps">${g.steps.map(([t, d], i) => `<li><span class="gnum" aria-hidden="true">${i + 1}</span><div><b>${esc(t)}</b><p>${rich(d)}</p></div></li>`).join("")}</ol>`) + "</section>";
      if (focus) box.querySelector("button")?.focus();
    };
    box.addEventListener("click", e => {
      const b = e.target.closest("button"); if (!b) return;
      const close = b.classList.contains("gclose"), list = load().filter(x => x != cur);
      localStorage.setItem("bmy_guide", JSON.stringify(close ? [...list, cur] : list));
      window.__guide(cur, true);
    });
  }
  // 상단 제목: 홈 외 화면은 메뉴 이름 + 설명 한 줄 (차이 18번)
  const h1 = document.querySelector(".hero h1"), homeH1 = h1.innerHTML, sub = document.createElement("p");
  sub.className = "herosub";
  window.__hero = v => {
    const m = v != "home" && headings[v];
    if (m) { h1.className = "pageh"; h1.textContent = m[0]; sub.textContent = m[1]; h1.after(sub) }
    else { h1.removeAttribute("class"); h1.innerHTML = homeH1; sub.remove() }
  };
  // 선택 상자: 원본 <select>는 숨기고 React와 같은 모양의 선택 목록을 만들어, 고르면 원본 select 값을 바꾸고 원본이 듣는 input 이벤트를 보냄 (차이 19번)
  const draws = [];
  for (const id of ["reg", "exp", "biz", "sort"]) {
    const s = document.getElementById(id), wrap = document.createElement("div"), btn = document.createElement("button");
    wrap.className = "sel"; wrap.dataset.sel = id;
    btn.type = "button"; btn.id = id + "-btn"; btn.className = "selbtn"; btn.setAttribute("aria-haspopup", "listbox");
    wrap.append(btn);
    let open = false, active = 0;
    const opts = () => [...s.options].map(o => [o.value, o.textContent]);
    const idx = () => Math.max(0, opts().findIndex(([v]) => v === s.value));
    const draw = () => {
      btn.textContent = opts()[idx()][1]; btn.setAttribute("aria-expanded", String(open));
      wrap.querySelector("ul")?.remove();
      if (!open) return;
      const ul = document.createElement("ul"); ul.className = "sellist"; ul.setAttribute("role", "listbox");
      opts().forEach(([v, t], i) => {
        const li = document.createElement("li"); li.setAttribute("role", "option"); li.dataset.value = v; li.setAttribute("aria-selected", String(i === idx()));
        if (i === active) li.className = "on";
        li.textContent = t;
        // 마우스를 올리면 강조 표시만 옮김 (목록을 새로 만들면 누른 항목과 뗀 항목이 달라져 클릭이 사라짐)
        li.addEventListener("pointerenter", () => { active = i; [...ul.children].forEach((x, j) => j === i ? x.className = "on" : x.removeAttribute("class")) });
        li.addEventListener("mousedown", e => e.preventDefault()); li.addEventListener("click", () => pick(i));
        ul.append(li);
      });
      wrap.append(ul);
    };
    const pick = i => { open = false; const v = opts()[i][0]; if (v !== s.value) { s.value = v; s.dispatchEvent(new Event("input", { bubbles: true })); s.dispatchEvent(new Event("change", { bubbles: true })) } draw() };
    btn.addEventListener("click", () => { if (open) open = false; else { active = idx(); open = true } draw() });
    document.addEventListener("pointerdown", e => { if (open && !wrap.contains(e.target)) { open = false; draw() } });
    s.style.display = "none";
    const lab = s.closest("label.sl");
    if (lab) { // 정렬: <label class="sl">정렬 <select></label> → <div class="sl"><span>정렬</span>…</div>
      const div = document.createElement("div"), span = document.createElement("span");
      div.className = "sl"; span.textContent = "정렬"; div.append(span, s, wrap); lab.replaceWith(div);
    } else s.after(wrap);
    draws.push(draw);
  }
  // 원본 render()가 저장된 조건으로 select 값을 되돌리므로, 그릴 때마다 선택 목록 글자도 맞춤
  window.__selSync = () => draws.forEach(d => d());
  (0, eval)('{ const r = render; render = function () { const x = r.apply(this, arguments); window.__selSync(); return x } }');
  // 모바일 메뉴: ☰ 버튼 · 어두운 배경 · 메뉴 링크를 감싸는 서랍을 React와 같은 구조로 만들고 같은 동작을 붙임 (차이 21번)
  {
    const w = document.querySelector("nav .w"), brand = document.getElementById("navhome");
    const ico = d => `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"></path></svg>`;
    const btn = document.createElement("button"), dim = document.createElement("div"), menu = document.createElement("div");
    btn.type = "button"; btn.className = "navbtn"; btn.setAttribute("aria-controls", "navmenu");
    dim.setAttribute("aria-hidden", "true"); menu.id = "navmenu";
    const stats = w.querySelector(".stats");
    menu.append(...[...w.children].filter(x => x !== brand && x !== stats));
    w.append(btn, dim, menu, stats); // 정책 현황 숫자는 서랍 밖 (로고 옆)
    // "마감 임박(7일 이내)" → <span>마감 임박<span class="nsub">(7일 이내)</span></span> (모바일에서 괄호 부분만 숨김)
    { const t = [...document.querySelector("#s2").parentNode.childNodes].find(n => n.nodeType == 3 && n.textContent == "마감 임박(7일 이내)"); const w = document.createElement("span"), sp = document.createElement("span"); sp.className = "nsub"; sp.textContent = "(7일 이내)"; w.append("마감 임박", sp); t.replaceWith(w) }
    let open = false;
    const set = v => {
      open = v;
      btn.setAttribute("aria-expanded", String(v)); btn.setAttribute("aria-label", v ? "메뉴 닫기" : "메뉴 열기");
      btn.innerHTML = ico(v ? "M6 6l12 12M18 6L6 18" : "M4 7h16M4 12h16M4 17h16");
      dim.className = "navdim" + (v ? " open" : ""); menu.className = "navmenu" + (v ? " open" : "");
      document.documentElement.classList.toggle("navlock", v);
    };
    set(false);
    btn.addEventListener("click", () => set(!open));
    dim.addEventListener("click", () => set(false));
    brand.addEventListener("click", () => set(false));
    menu.addEventListener("click", e => { if (e.target.closest("a")) set(false) }, true);
    stats.addEventListener("click", () => set(false), true);
    document.addEventListener("keydown", e => { if (e.key == "Escape" && open) { set(false); btn.focus() } });
    document.addEventListener("focusin", e => { if (open && !document.querySelector("nav").contains(e.target)) set(false) });
    matchMedia("(max-width:720px)").addEventListener("change", e => { if (!e.matches) set(false) });
  }
  // 달력: 관심 정책은 날짜 칸·날짜 팝업에서 맨 앞에, 분야·정책명 앞에 ★ (차이 38번)
  const redefineAll = (name, from, to) => {
    const src = window[name].toString();
    if (!src.includes(from)) throw new Error(`원본 ${name}()에서 바꿀 코드를 찾지 못함`);
    (0, eval)(`${name} = ` + src.split(from).join(to));
  };
  window.__star = p => fav.includes(p.id) ? '<span class="favstar" aria-hidden="true">★ </span>' : "";
  window.__favFirst = (s, e) => { const all = [...(s || []).map(p => [p, "s"]), ...(e || []).map(p => [p, "e"])]; return [...all.filter(([p]) => fav.includes(p.id)), ...all.filter(([p]) => !fav.includes(p.id))] };
  redefine("renderCal", '${(s2||[]).map(p=>`<span class="cnt s">${ccat(p)}</span>`).join("")}${(e||[]).map(p=>`<span class="cnt">${ccat(p)}</span>`).join("")}',
    '${__favFirst(s2,e).map(([p,t])=>`<span class="cnt${t=="s"?" s":""}">${__star(p)}${ccat(p)}</span>`).join("")}');
  window.__title = p => fav.includes(p.id) ? `<span>${__star(p)}${p.title}</span>` : p.title; // 정책명 앞 ★ (★과 정책명을 한 span으로)
  // 달력 범례: 네모 표시 대신 분야 글자와 같은 배경색 글자 (차이 46번)
  redefine("renderCal", '<div class="calleg" aria-hidden="true"><span><i class="lg s"></i>접수 시작</span><span><i class="lg"></i>마감</span></div>', '<div class="calleg" aria-hidden="true"><span class="cnt s">접수 시작</span><span class="cnt">마감</span></div>');
  redefineAll("renderCal", 'data-cal="${p.id}">${p.title}</button>', 'data-cal="${p.id}">${__title(p)}</button>');
  redefine("calPop", 'data-cal="${p.id}">${p.title}</button>', 'data-cal="${p.id}">${__title(p)}</button>');
  redefine("calPop", '${(sv||[]).map(p=>row(p,"접수 시작")).join("")}${(ev||[]).map(p=>row(p,"마감")).join("")}', '${__favFirst(sv,ev).map(([p,t])=>row(p,t=="s"?"접수 시작":"마감")).join("")}');
  // 마이페이지 (차이 39번): 메뉴 맨 끝 링크 + 관심 정책·신청 기록과 같은 영역(#sideview)에 최근 본 정책 목록
  {
    const a = document.createElement("a"); a.href = "#"; a.id = "navmy"; a.textContent = "마이페이지";
    document.getElementById("navcond").after(a);
    a.addEventListener("click", e => { e.preventDefault(); setView("my") });
    window.__my = el => {
      const L = recentGet().map(id => P.find(p => p.id == id)).filter(Boolean), V = { "모집 중": "ok", "마감 임박": "dd", "접수 예정": "upcoming", "확인 필요": "chk", "마감": "gr" };
      el.innerHTML = `<div class="myhead"><h2>최근 본 정책 <span class="meta">${L.length}건</span></h2>${L.length ? '<button class="ic" data-myclear="1">전체 지우기</button>' : ""}</div>`
        + (L.length ? L.map(p => { const st = status(p); return `<div class="alr myrow"><span class="badge ${V[st]}">${st}</span><div class="mytxt"><button class="lnk" data-cal="${p.id}">${p.title}</button><div class="meta">${rowMeta(p)}</div></div><button type="button" class="myx" data-myx="${p.id}" aria-label="최근 본 정책에서 지우기: ${p.title}"><span aria-hidden="true">✕</span></button></div>` }).join("")
          : '<div class="empty">아직 본 정책이 없어요<br>정책 카드의 자세히 보기를 열면 이곳에 모입니다.</div>');
    };
    document.addEventListener("click", e => {
      const x = e.target.closest("[data-myx]"), c = e.target.closest("[data-myclear]");
      if (x) { recentSet(recentGet().filter(i => i != x.dataset.myx)); renderSide() }
      else if (c && confirm("최근 본 정책을 모두 지울까요?")) { recentSet([]); renderSide() }
    });
    redefine("renderSide", 'if(curView=="fav"){', 'if(curView=="my")window.__my(el);else if(curView=="fav"){');
    redefine("setView", '$("sideview").style.display=v=="fav"||v=="rec"?"":"none"', '$("sideview").style.display=v=="fav"||v=="rec"||v=="my"?"":"none"');
    redefine("setView", '["rec","navrec"]]', '["rec","navrec"],["my","navmy"]]');
    redefine("setView", 'if(v=="fav"||v=="rec")renderSide()', 'if(v=="fav"||v=="rec"||v=="my")renderSide()');
  }
  // 다른 화면으로 가면 달력 날짜 팝업 닫기 + 상단 제목 바꾸기
  (0, eval)('{ const sv = setView; setView = function (v) { if (v != "cal") calSel = null; const x = sv(v); window.__hero(v); window.__guide(v); return x } }');
  window.render();
};
// 클릭 후 상세 영역 등장 애니메이션(0.2초)이 끝날 때까지 기다림 (연속 클릭 시 타이밍 차이 방지)
const tap = async (p, sel) => { await p.click(sel); await p.waitForTimeout(250) };
// 선택 상자에서 값 고르기 (상자를 눌러 목록을 연 뒤 항목 클릭)
const pick = async (p, id, v) => { await p.click(`[data-sel="${id}"] .selbtn`); await p.waitForTimeout(250); await p.click(`[data-sel="${id}"] [data-value="${v}"]`) };

const desktop = [
  ["home", async p => { }],
  ["hover-nav", async p => { await p.hover("#navpol"); await settle(p, 400) }], // 메뉴에 마우스를 올려도 안내판이 열리지 않음
  ["hero-cta", async p => { await p.click("#herocta"); await p.mouse.move(5, 890); await settle(p) }],
  ["chip-농지", async p => { await p.click("#cats >> text=농지"); await settle(p, 300) }],
  ["chip-농지-off", async p => { await p.click("#cats >> text=농지"); await settle(p, 300) }],
  ["chip-org", async p => { await p.click("#orgs >> text=서귀포농업기술센터"); await settle(p, 300) }],
  ["chip-org-off", async p => { await p.click("#orgs >> text=서귀포농업기술센터"); await settle(p, 300) }],
  ["age", async p => { await p.fill("#age", "1994"); await settle(p, 300) }],
  ["open-reg", async p => { await p.click('[data-sel="reg"] .selbtn'); await settle(p, 300) }],
  ["region", async p => { await p.click('[data-sel="reg"] [data-value="제주시"]'); await settle(p, 300) }],
  ["exp", async p => { await pick(p, "exp", "1"); await settle(p, 300) }],
  ["open-card2", async p => { await p.locator(".card").nth(1).locator("text=자세히 보기").first().click(); await p.mouse.move(5, 890); await settle(p) }],
  ["scroll-card2", async p => { await p.locator(".card").nth(1).scrollIntoViewIfNeeded(); await p.evaluate(() => window.scrollBy(0, 300)); await settle(p, 300) }],
  ["doc-check", async p => { const c = p.locator(".ex input[type=checkbox]").first(); if (await c.count()) await c.click(); await settle(p, 300) }],
  ["rv-write", async p => { await tap(p, ".rv >> text=후기 쓰기"); await settle(p, 300) }],
  ["rv-star", async p => { await tap(p, ".rv .rvi >> text=4점"); await tap(p, ".rv .rvi >> text=신청이 쉬워요"); await tap(p, ".rv .rvi >> text=서류가 복잡해요"); await settle(p, 300) }],
  ["rv-submit-short", async p => { await p.fill(".rv textarea", "짧음"); await tap(p, ".rv >> text=후기 등록"); await settle(p, 300) }],
  ["rv-submit", async p => { await p.fill(".rv textarea", "신청 과정이 생각보다 간단했어요.\n추천합니다."); await tap(p, ".rv >> text=후기 등록"); await settle(p, 300) }],
  ["rv-filter", async p => { await tap(p, ".rv >> text=별점 높은순"); await tap(p, ".rv [aria-label='별점 필터'] >> text=4점"); await settle(p, 300) }],
  ["rv-edit", async p => { await tap(p, ".rv >> text=내 후기 수정"); await settle(p, 300) }],
  ["rv-edit-submit", async p => { await tap(p, ".rv .rvi >> text=5점"); await p.fill(".rv textarea", "다시 써 보니 더 좋았어요."); await tap(p, ".rv >> text=후기 등록"); await settle(p, 300) }],
  ["rv-delete", async p => { await tap(p, ".rv >> text=내 후기 삭제"); await settle(p, 300) }],
  ["rv-rewrite", async p => { await tap(p, ".rv >> text=후기 쓰기"); await tap(p, ".rv .rvi >> text=3점"); await p.fill(".rv textarea", "세 번째 후기입니다."); await tap(p, ".rv >> text=후기 등록"); await settle(p, 300) }],
  ["rec-chip", async p => { await p.click(".ex [aria-label='신청 기록'] >> text=신청 준비 중"); await settle(p, 300) }],
  ["fav", async p => { await p.locator(".card").nth(0).locator("button.ic").click(); await settle(p, 300) }],
  ["search-type", async p => { await p.click("#q"); await p.keyboard.type("농기"); await settle(p, 500) }],
  ["search-arrow", async p => { await p.keyboard.press("ArrowDown"); await p.keyboard.press("ArrowDown"); await settle(p, 200) }],
  ["search-enter", async p => { await p.keyboard.press("Enter"); await settle(p) }],
  ["search-clear", async p => { await p.click("text=검색어 지우기"); await settle(p, 300) }],
  ["search-땅", async p => { await p.fill("#q", "땅"); await p.click("#goto"); await settle(p) }],
  ["search-esc", async p => { await p.fill("#q", ""); await p.keyboard.type("교"); await settle(p, 500); await p.keyboard.press("ArrowUp"); await p.keyboard.press("Escape"); await settle(p, 200) }],
  ["search-click", async p => { await p.keyboard.type("육"); await settle(p, 500); await p.locator("#ac li").first().click(); await p.mouse.move(5, 890); await settle(p) }],
  ["hide-off", async p => { await p.uncheck("#hide"); await settle(p, 300) }],
  ["reset", async p => { await p.click("#reset"); await settle(p, 300) }],
  ["open-sort", async p => { await p.click('[data-sel="sort"] .selbtn'); await settle(p, 300) }],
  ["sort-due", async p => { await p.click('[data-sel="sort"] [data-value="due"]'); await settle(p, 300) }],
  ["hideend", async p => { await p.check("#hideend"); await settle(p, 300) }],
  // 쪽 번호가 생기도록 마감 정책 숨기기를 끈 뒤 이동 (정책 데이터가 바뀌어도 시나리오가 멈추지 않게, 버튼이 있을 때만 누름)
  ["hideend-off", async p => { await p.uncheck("#hideend"); await settle(p, 300) }],
  ["page2", async p => { const b = p.locator("#pager button[aria-label='2페이지']"); if (await b.count()) await b.click(); await p.mouse.move(5, 890); await settle(p) }],
  ["page-prev", async p => { const b = p.locator("#pager [aria-label='이전 페이지'][aria-disabled='false']"); if (await b.count()) await b.click(); await p.mouse.move(5, 890); await settle(p) }],
  ["nav-cal", async p => { await p.click("#navcal"); await p.mouse.move(5, 890); await settle(p) }],
  ["cal-day", async p => { await p.locator("#calview .dcell button.day").first().click(); await settle(p, 300) }],
  ["cal-esc", async p => { await p.keyboard.press("Escape"); await settle(p, 300) }],
  ["cal-day-last", async p => { await p.locator("#calview .dcell button.day").last().click(); await settle(p, 300) }],
  ["cal-close-btn", async p => { await p.click("#calview .calpop .cpx"); await settle(p, 300) }],
  ["cal-reopen", async p => { await p.locator("#calview .dcell button.day").last().click(); await settle(p, 300) }],
  ["cal-outside", async p => { await p.mouse.click(5, 600); await settle(p, 300) }],
  ["cal-prev", async p => { await p.click("[aria-label='이전 달']"); await settle(p, 300) }],
  ["cal-more", async p => { const b = p.locator(".calmore"); if (await b.count()) await b.click(); await settle(p, 300) }],
  ["cal-day2", async p => { await p.locator("#calview .dcell button.day").nth(1).click(); await settle(p, 300) }],
  ["cal-stats-click", async p => { await p.click("nav .stats >> text=모집 중"); await p.mouse.move(5, 890); await settle(p) }],
  ["back-cal", async p => { await p.click("#navcal"); await p.mouse.move(5, 890); await settle(p) }],
  ["cal-lnk", async p => { await p.locator("#calview .clist .lnk").first().click(); await p.mouse.move(5, 890); await settle(p, 1200) }],
  ["nav-fav", async p => { await p.click("nav .stats >> text=관심 정책"); await p.mouse.move(5, 890); await settle(p) }],
  ["nav-rec", async p => { await p.click("#navrec"); await p.mouse.move(5, 890); await settle(p) }],
  ["rec-change", async p => { await p.locator("#sideview .chip >> text=신청 완료").first().click(); await settle(p, 300) }],
  ["rec-delete", async p => { await p.locator("#sideview >> text=기록 삭제").first().click(); await settle(p, 300) }],
  ["fav-again", async p => { await p.click("nav .stats >> text=관심 정책"); await p.mouse.move(5, 890); await settle(p) }],
  ["fav-remove", async p => { await p.locator("#sideview >> text=★ 해제").first().click(); await settle(p, 300) }],
  ["nav-home", async p => { await p.click("#navhome"); await p.mouse.move(5, 890); await settle(p) }],
  ["home-scroll", async p => { await p.evaluate(() => window.scrollTo(0, 700)); await settle(p, 300) }],
  ["home-menu-cond", async p => { await p.click(".mitem >> text=내 조건 설정"); await p.mouse.move(5, 890); await settle(p) }],
  ["nav-home2", async p => { await p.click("#navhome"); await p.mouse.move(5, 890); await settle(p) }],
  ["home-now", async p => { await p.locator(".nowc").first().click(); await p.mouse.move(5, 890); await settle(p, 1200) }],
  ["stats-due", async p => { await p.click("nav .stats >> text=마감 임박"); await p.mouse.move(5, 890); await settle(p) }],
  ["nav-cond", async p => { await p.click("#navcond"); await p.mouse.move(5, 890); await settle(p) }],
  // 마이페이지: 최근 본 정책 → 하나 지우기 → 정책명으로 이동 → 전체 지우기 (확인 창은 '확인') (차이 39번)
  ["nav-my", async p => { await p.click("#navmy"); await p.mouse.move(5, 890); await settle(p) }],
  ["my-remove", async p => { await p.locator(".myrow .myx").first().click(); await settle(p, 300) }],
  ["my-lnk", async p => { await p.locator(".myrow .lnk").nth(1).click(); await p.mouse.move(5, 890); await settle(p, 1200) }],
  ["nav-my2", async p => { await p.click("#navmy"); await p.mouse.move(5, 890); await settle(p) }],
  ["my-clear", async p => { p.once("dialog", d => d.accept()); await p.click(".myhead >> text=전체 지우기"); await settle(p, 300) }],
  // 이용 가이드 닫기 → 다른 화면은 그대로 열림 → 다시 보기
  ["guide-close", async p => { await p.click("#navcal"); await p.mouse.move(5, 890); await settle(p); await p.click(".guide .gclose"); await settle(p, 300) }],
  ["guide-other", async p => { await p.click("#navrec"); await p.mouse.move(5, 890); await settle(p) }],
  ["guide-back", async p => { await p.click("#navcal"); await p.mouse.move(5, 890); await settle(p) }],
  ["guide-reopen", async p => { await p.click(".guideopen .lnk"); await settle(p, 300) }],
  // 시연용 예시 후기가 있는 정책을 펼쳐 후기 목록까지 비교 (차이 31번)
  ["sample-rv-card", async p => { await p.click("#navpol"); await p.fill("#q", "영농정착지원사업"); await p.click("#goto"); await settle(p); await p.locator(".card", { hasText: "청년농업인 영농정착지원사업" }).first().locator("text=자세히 보기").first().click(); await p.mouse.move(5, 890); await settle(p) }],
  ["sample-rv-list", async p => { await tap(p, ".rv >> text=자세히 보기"); await p.locator(".rv .rvi").first().scrollIntoViewIfNeeded(); await settle(p, 300) }],
];
const mobile = [
  ["home", async p => { }],
  ["home-scroll", async p => { await p.evaluate(() => window.scrollTo(0, 900)); await settle(p, 300) }],
  ["menu-list", async p => { await p.click(".mitem >> text=정책 모아보기"); await settle(p) }],
  ["top", async p => { await p.evaluate(() => window.scrollTo(0, 0)); await settle(p, 300) }],
  ["chip-sts", async p => { await p.click('#sts >> text="마감"'); await settle(p, 300) }],
  ["open-card", async p => { await p.locator(".card").nth(0).locator("text=자세히 보기").first().click(); await settle(p) }],
  ["scroll-ex", async p => { await p.locator(".ex").first().scrollIntoViewIfNeeded(); await settle(p, 300) }],
  // 모바일 메뉴: ☰ 버튼으로 서랍을 연 뒤 메뉴 이동 (태블릿 너비에서는 버튼이 없어 막대에서 바로 이동)
  ["menu-open", async p => { await p.evaluate(() => window.scrollTo(0, 0)); if (await p.isVisible(".navbtn")) await p.click(".navbtn"); await settle(p, 400) }],
  ["menu-esc", async p => { if (await p.isVisible(".navbtn")) { await p.keyboard.press("Escape"); await settle(p, 400); await p.click(".navbtn"); await settle(p, 400) } }],
  ["cal", async p => { await p.click("#navcal"); await settle(p) }],
  ["menu-dim", async p => { if (await p.isVisible(".navbtn")) { await p.click(".navbtn"); await settle(p, 400); await p.mouse.click(30, 400); await settle(p, 400) } }],
  ["cal-day", async p => { await p.locator("#calview .dcell button.day").first().click(); await settle(p, 300) }],
  ["cal-day-r", async p => { await p.locator("#calview .dcell button.day").last().click(); await settle(p, 300) }],
  ["footer", async p => { await p.evaluate(() => window.scrollTo(0, 99999)); await settle(p, 300) }],
];

async function state(p) {
  return p.evaluate(() => {
    const a = document.activeElement;
    const desc = a && a !== document.body ? a.tagName + "#" + (a.id || "") + "." + (a.className || "") + ":" + (a.textContent || "").trim().slice(0, 30) : "BODY";
    // 화면에 보이는 모든 요소(+ ::before/::after)의 계산된 스타일. React의 #root 래퍼는 제외
    const els = [...document.body.querySelectorAll("*")].filter(e => e.id !== "root" && e.tagName !== "SCRIPT" && e.getClientRects().length);
    // margin은 auto일 때 Chrome이 계산 시점에 따라 다른 값을 돌려주므로 제외하고, 대신 실제 위치·크기(rect)를 비교
    const props = [...getComputedStyle(document.body)].filter(n => !n.startsWith("margin") && !n.startsWith("--")); // CSS 변수 이름 자체는 화면과 무관하므로 제외 (실제 적용된 값만 비교)
    const css = (cs) => props.map(n => n + ":" + cs.getPropertyValue(n)).join(";");
    const rect = e => { const r = e.getBoundingClientRect(); return `rect:${r.x.toFixed(2)},${r.y.toFixed(2)},${r.width.toFixed(2)},${r.height.toFixed(2)};` };
    window.__cs = els.map(e => { let t = rect(e) + css(getComputedStyle(e)); for (const ps of ["::before", "::after"]) { const c = getComputedStyle(e, ps); if (c.content != "none" && c.content != "normal") t += "|" + ps + "|" + css(c) } return t });
    const hash = t => { let h = 5381; for (let i = 0; i < t.length; i++) h = (h * 33 + t.charCodeAt(i)) | 0; return h };
    const sigs = els.map(e => e.tagName + (typeof e.className == "string" && e.className.trim() ? "." + e.className.trim().split(/\s+/).join(".") : ""));
    return { y: Math.round(window.scrollY), focus: desc, text: document.body.innerText, view: document.body.dataset.view, sigs, hashes: window.__cs.map(hash), ls: Object.fromEntries(Object.keys(localStorage).filter(k => k != "bmy_uid").sort().map(k => [k, localStorage.getItem(k).replace(/"id":"r\d+"/g, "\"id\":\"R\"").replace(/"authorId":"u\w+"/g,"\"authorId\":\"U\"")])) };
  });
}
// 계산된 스타일 비교: 요소 순서가 다르거나 스타일이 다른 첫 요소를 찾아 다른 속성을 알려줌
async function styleDiff(pages, o, r) {
  if (o.sigs.join() != r.sigs.join()) { const i = o.sigs.findIndex((x, j) => x != r.sigs[j]); return `elements differ @${i}: ${o.sigs[i]} vs ${r.sigs[i]} (count ${o.sigs.length} vs ${r.sigs.length})` }
  const i = o.hashes.findIndex((x, j) => x != r.hashes[j]); if (i < 0) return null;
  const [a, b] = await Promise.all([pages.orig.evaluate(i => window.__cs[i], i), pages.react.evaluate(i => window.__cs[i], i)]);
  const A = a.split(";"), B = b.split(";"), d = A.map((x, j) => x != B[j] ? x + " ≠ " + B[j] : null).filter(Boolean);
  return `style differs @${i} ${o.sigs[i]} (${o.hashes.filter((x, j) => x != r.hashes[j]).length}개 요소): ${d.slice(0, 4).join(" , ")}`;
}
function diff(a, b, name) {
  const A = PNG.sync.read(a), B = PNG.sync.read(b);
  if (A.width != B.width || A.height != B.height) return `size ${A.width}x${A.height} vs ${B.width}x${B.height}`;
  const D = new PNG({ width: A.width, height: A.height });
  const n = pixelmatch(A.data, B.data, D.data, A.width, A.height, { threshold: 0.05 });
  if (n) { fs.writeFileSync(path.join(OUT, `${name}-orig.png`), a); fs.writeFileSync(path.join(OUT, `${name}-react.png`), b); fs.writeFileSync(path.join(OUT, `${name}-diff.png`), PNG.sync.write(D)) }
  return n;
}
async function run(browser, label, steps, ctxOpts, fullPage = false) {
  const ctx = {}, pages = {};
  for (const k of ["orig", "react"]) {
    ctx[k] = await browser.newContext(ctxOpts); pages[k] = await ctx[k].newPage();
    // 오늘 날짜를 고정: 날짜가 지나 이번 달 달력에 일정이 없어지면 달력 단계가 멈추므로, 일정이 있는 날로 맞춤 (타이머는 그대로 동작)
    await pages[k].clock.setFixedTime(FIXED_TODAY);
    pages[k].on("pageerror", e => console.log(`[${label}/${k}] pageerror`, e.message));
    pages[k].on("console", m => { if (m.type() == "error" || m.type() == "warning") console.log(`[${label}/${k}] console.${m.type()}`, m.text().slice(0, 200)) });
    await pages[k].goto(URLS[k], { waitUntil: "networkidle" }); await pages[k].evaluate(() => document.fonts.ready);
    if (k == "orig") { if (ORIGINAL_OVERRIDES) await pages[k].addStyleTag({ content: ORIGINAL_OVERRIDES }); await pages[k].evaluate(ORIGINAL_SCRIPT, { policies: POLICIES, headings: PAGE_HEADINGS, guides: PAGE_GUIDES, samples: SAMPLE_REVIEWS }) }
    // 브라우저의 스크롤 고정(scroll anchoring)은 양쪽 모두 끄고 비교.
    // 원본은 화면을 다시 그릴 때마다 요소를 새로 만들어 이 기능이 거의 동작하지 않았고, React는 요소를 유지해 동작함 (docs/differences.md)
    await pages[k].addStyleTag({ content: "*{overflow-anchor:none!important}" });
    // 의견 남기기 버튼·창은 원본에 없는 기능이라 React 쪽에서 숨기고 비교 (docs/differences.md 28번)
    if (k == "react") await pages[k].addStyleTag({ content: ".fbbtn,.fbdlg{display:none!important}" });
    await settle(pages[k], 500);
  }
  let bad = 0;
  for (const [name, fn] of steps) {
    const res = {};
    for (const k of ["orig", "react"]) { await fn(pages[k]); res[k] = { shot: await pages[k].screenshot({ fullPage }), st: await state(pages[k]) } }
    const px = diff(res.orig.shot, res.react.shot, `${label}-${name}`);
    const o = res.orig.st, r = res.react.st, probs = [];
    if (px) probs.push("pixels:" + px);
    if (o.y != r.y) probs.push(`scrollY ${o.y} vs ${r.y}`);
    if (o.view != r.view) probs.push(`view ${o.view} vs ${r.view}`);
    if (o.text != r.text) probs.push("innerText differs");
    const sd = await styleDiff(pages, o, r); if (sd) probs.push(sd);
    if (JSON.stringify(o.ls) != JSON.stringify(r.ls)) probs.push("localStorage differs " + JSON.stringify(o.ls).slice(0, 300) + " || " + JSON.stringify(r.ls).slice(0, 300));
    if (o.focus != r.focus) { if (o.focus == "BODY") focusNotes.push(label + " " + name + " → " + r.focus); else probs.push(`focus [${o.focus}] vs [${r.focus}]`) }
    if (probs.length) bad++;
    console.log(`${probs.length ? "✗" : "✓"} ${label} ${name}${probs.length ? "  " + probs.join(" | ") : ""}`);
    if (o.text != r.text) { const ol = o.text.split("\n"), rl = r.text.split("\n"); for (let i = 0; i < Math.max(ol.length, rl.length); i++) if (ol[i] != rl[i]) { console.log("   text@" + i, JSON.stringify(ol[i]), "vs", JSON.stringify(rl[i])); break } }
  }
  for (const k in ctx) await ctx[k].close();
  return bad;
}
const focusNotes = [];
const browser = await chromium.launch();
// 미리 한 번 열어 둠: 코드 변경 직후 Vite가 첫 로딩 때 의존성을 최적화하며 페이지를 새로고침하는 것을 비교 전에 끝내기 위함
{ const c = await browser.newContext(), p = await c.newPage(); for (const u of Object.values(URLS)) { await p.goto(u, { waitUntil: "networkidle" }); await p.waitForTimeout(1500) } await c.close() }
const only = process.argv[2];
let bad = 0;
const suites = [
  ["desktop", desktop, { viewport: { width: 1280, height: 900 } }],
  ["desktop-full", desktop.slice(0, 1).concat([["list", async p => { await p.click("#herocta"); await settle(p) }]]), { viewport: { width: 1280, height: 900 } }, true],
  ["dark", desktop.slice(0, 12), { viewport: { width: 1280, height: 900 }, colorScheme: "dark" }],
  ["tablet", mobile, { viewport: { width: 768, height: 1024 } }],
  ["mobile", mobile, { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }],
  ["mobile-full", mobile.slice(0, 1), { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }, true],
];
try {
  for (const [label, steps, opts, full] of suites) {
    if (only && only != label) continue;
    let n = await run(browser, label, steps, opts, full);
    // 실패한 묶음은 한 번 더 실행: 두 번 모두 다를 때만 실제 차이로 봄 (브라우저 타이밍에 따른 일시적 차이 제외)
    if (n) { console.log(`\n↻ ${label} 다시 실행`); n = await run(browser, label, steps, opts, full) }
    bad += n;
  }
} finally {
  await browser.close();
  await server.close();
}
// 포커스는 의도적으로 원본과 다르게 함 (docs/differences.md 참고) → 실패로 치지 않고 건수만 표시
console.log("\n[의도된 차이] 포커스 유지 " + focusNotes.length + "건 (원본은 다시 그릴 때 포커스를 잃음)");
console.log(bad ? `\n✗ ${bad}단계가 다릅니다. compare-results/ 폴더의 이미지를 확인하세요.` : "\n✓ 모든 단계가 원본과 같습니다.");
process.exit(bad ? 1 : 0);
