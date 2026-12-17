// 내 조건과 정책 자격을 비교하는 판정 함수. 결과: "ok"(일치) · "no"(불일치) · "unknown"(확인 필요)
// 판정 근거는 공고 원문에서 만든 판정 규칙(정책의 conditionRules)뿐. 규칙이 없는 조건은 "확인 필요"
// 원칙: 확실할 때만 일치·불일치. 애매하면 "확인 필요" + 짧은 이유 (신청할 수 있는 사람에게서 정책을 숨기지 않도록, docs/differences.md 41번)
//
// conditionRules 형식 (조건마다 없으면 "명시 없음")
//   age:    { birth: ["YYYY-MM-DD"|null, "YYYY-MM-DD"|null] }  출생 기간(양 끝 포함) — 공고에 출생연도·생년월일이 있으면 이것이 기준
//           { min, max, at? }  만 나이 범위(양 끝 포함). at: 나이를 따지는 날(없으면 오늘)
//   region: { allow: ["제주시", "서귀포시"] }  신청할 수 있는 시 (없으면 시 제한 없음)
//   exp:    { min?, max?, independent? }  영농경력 햇수 범위(양 끝 포함). independent: 독립 영농경력 기준
//   biz:    { required: true }  농업경영체 등록 필요
//   공통:   note  — 기본 판정이 일치여도 이 이유로 "확인 필요" (거주 기간, 관내 일부 지역 등 입력으로 알 수 없는 조건)
//           alt   — "여러 조건 중 하나만 맞으면 됨": 이 조건이 안 맞아도 불일치 대신 "확인 필요"
import { EXPERIENCE_RANGES } from "../constants/conditions";
import { TODAY, parseYmd } from "./date";

export const REASON_ALT = "다른 조건으로도 신청할 수 있어요";

/** 기본 판정 뒤 공통 규칙(note · alt) 적용 → [결과, 이유|null] */
function finish(rule, result, reason = null) {
  if (result == "ok" && rule.note) return ["unknown", rule.note];
  if (result == "no" && rule.alt) return ["unknown", REASON_ALT];
  return [result, result == "ok" ? null : reason];
}

/** 연령: 출생연도만 알고 생일은 모르므로, 생일에 따라 결과가 갈리면 "확인 필요" */
export function checkAge(rule, birthYear) {
  if (!rule || birthYear == null) return ["unknown", null];
  if (rule.birth) {
    const [from, to] = rule.birth.map(parseYmd), first = new Date(birthYear, 0, 1), last = new Date(birthYear, 11, 31);
    if ((from && last < from) || (to && first > to)) return finish(rule, "no");
    if ((!from || first >= from) && (!to || last <= to)) return finish(rule, "ok");
    return finish(rule, "unknown", "생년월일에 따라 달라요");
  }
  if (rule.min != null || rule.max != null) {
    const at = (rule.at && parseYmd(rule.at)) || TODAY, older = at.getFullYear() - birthYear; // 그해 생일이 지났으면 older, 아니면 older - 1
    const fits = a => (rule.min == null || a >= rule.min) && (rule.max == null || a <= rule.max);
    const a = fits(older - 1), b = fits(older);
    return a && b ? finish(rule, "ok") : !a && !b ? finish(rule, "no") : finish(rule, "unknown", "생일에 따라 달라요");
  }
  return finish(rule, "ok");
}

/** 지역: 시 단위 (관내 일부 지역·거주 기간 같은 조건은 note로 "확인 필요") */
export function checkRegion(rule, region) {
  if (!rule || !region) return ["unknown", null];
  return finish(rule, !rule.allow || rule.allow.includes(region) ? "ok" : "no");
}

/** 영농경력: 고른 구간이 기준 안에 다 들어가면 일치, 전혀 안 겹치면 불일치, 걸쳐 있으면 확인 필요 */
export function checkExp(rule, exp) {
  if (!rule || exp == null) return ["unknown", null];
  const [lo, hi] = EXPERIENCE_RANGES[exp], min = rule.min ?? 0, max = rule.max ?? Infinity;
  if (lo >= min && hi <= max) return finish(rule, "ok");
  // 독립 영농경력 기준인데 경력이 더 길면: 입력한 경력 중 독립 경력은 더 짧을 수 있으므로 불일치로 단정하지 않음
  if (lo > max && rule.independent) return finish(rule, "unknown", "독립 영농경력 기준이에요");
  if (hi < min || lo > max) return finish(rule, "no");
  return finish(rule, "unknown", "경력 구간이 기준에 걸쳐 있어요");
}

/** 농업경영체 등록 */
export function checkBiz(rule, biz) {
  if (!rule || biz == null) return ["unknown", null];
  return finish(rule, !rule.required || biz ? "ok" : "no");
}

/** 네 가지 조건 판정 [이름, 결과, 이유|null] + 종합 결과(overall) + 일치 개수(score) */
export function evaluate(p, u) {
  const r = p.conditionRules || {};
  const c = [["연령", ...checkAge(r.age, u.birthYear)], ["지역", ...checkRegion(r.region, u.region)], ["영농경력", ...checkExp(r.exp, u.exp)], ["농업경영체 등록", ...checkBiz(r.biz, u.biz)]];
  const s = c.map(x => x[1]); const overall = s.includes("no") ? "no" : s.includes("unknown") ? "unknown" : "ok";
  return { checks: c, overall, score: s.filter(x => x == "ok").length }
}

/** 출생연도 입력값 → 숫자 (1900년~올해가 아니면 null) */
export function toBirthYear(v) {
  const y = /^\d{4}$/.test(String(v).trim()) ? +v : NaN;
  return y >= 1900 && y <= TODAY.getFullYear() ? y : null;
}

/** 저장된 내 조건(문자열) → 판정에 쓰는 값(숫자·null) */
export function toProfile(S) { return { birthYear: toBirthYear(S.birthYear), region: S.region, exp: S.exp === "" ? null : +S.exp, biz: S.biz === "" ? null : S.biz === "1" } }

/** 내 조건 중 하나라도 입력됐는지 ("조건 불일치 숨기기" 자동 켜기 기준) */
export function hasProfile(S) { return S.birthYear !== "" || !!S.region || S.exp !== "" || S.biz !== "" }

/** 간단 자체 테스트 (콘솔에 결과 출력) */
export function runEligibilitySelfTest() {
  const t = []; const eq = (n, a, b) => t.push([n, a[0] === b]);
  const at = { min: 18, max: 39, at: "2026-06-01" };
  eq("출생 범위 안", checkAge({ birth: ["1985-01-01", "2008-12-31"] }, 1990), "ok");
  eq("출생 범위 밖", checkAge({ birth: ["1985-01-01", "2008-12-31"] }, 1984), "no");
  eq("출생 범위 경계(1월 2일부터)", checkAge({ birth: ["1986-01-02", null] }, 1986), "unknown");
  eq("만 나이 안", checkAge(at, 1995), "ok"); eq("만 나이 밖", checkAge(at, 1980), "no");
  eq("만 나이 경계(생일에 따라)", checkAge(at, 1986), "unknown");
  eq("연령 규칙 없음", checkAge(undefined, 1990), "unknown"); eq("출생연도 미입력", checkAge(at, null), "unknown");
  eq("다른 조건으로도 가능(alt)", checkAge({ max: 39, alt: true }, 1960), "unknown");
  eq("지역 허용", checkRegion({ allow: ["제주시"] }, "제주시"), "ok"); eq("지역 불일치", checkRegion({ allow: ["제주시"] }, "서귀포시"), "no");
  eq("지역 일치지만 거주 기간 조건", checkRegion({ allow: ["제주시", "서귀포시"], note: "3년 이상 거주 조건이 있어요" }, "제주시"), "unknown");
  eq("경력 3년 이하 vs 3년 이하", checkExp({ max: 3 }, 1), "ok"); eq("경력 10년 이상 vs 3년 이하", checkExp({ max: 3 }, 4), "no");
  eq("독립 영농경력 기준이면 불일치로 단정 안 함", checkExp({ max: 3, independent: true }, 4), "unknown");
  eq("경력 준비 중 vs 3년 이상", checkExp({ min: 3 }, 0), "no");
  eq("경영체 필요 vs 미등록", checkBiz({ required: true }, false), "no"); eq("경영체 명시 없음→확인 필요", checkBiz(undefined, true), "unknown");
  t.push(["전체 불일치 우선", evaluate({ conditionRules: { age: { birth: ["2000-01-01", null] } } }, { birthYear: 1990, region: "", exp: null, biz: null }).overall === "no"]);
  const bad = t.filter(x => !x[1]); if (bad.length) console.warn("자체 테스트 실패:", bad.map(x => x[0])); else console.info("자체 테스트 " + t.length + "/" + t.length + " 통과")
}
