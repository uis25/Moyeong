// 내 조건 (출생연도·지역·경력·경영체 등록·카테고리·모집 상태)
// 저장 키는 원본과 같은 형식 {age, region, exp, biz, cats, sts}. "age" 칸에 출생연도를 저장 (예전 만 나이 값은 출생연도가 아니므로 비움)
import { readJSON, writeJSON, STORAGE_KEYS } from "./storage";
import { CATEGORIES, STATUSES, EMPTY_CONDITIONS } from "../constants/conditions";
import { AGENCY_GROUPS } from "../constants/agencies";

/** 저장된 내 조건. 예전 형식이나 없어진 카테고리·상태는 정리해서 돌려줌 */
export async function getConditions() {
  const s = readJSON(STORAGE_KEYS.conditions, {});
  const c = { ...EMPTY_CONDITIONS, region: s.region ?? "", exp: s.exp ?? "", biz: s.biz ?? "", cats: s.cats, sts: s.sts, orgs: s.orgs };
  c.birthYear = /^\d{4}$/.test(String(s.age ?? "")) ? String(s.age) : "";
  c.cats = (c.cats || []).filter(x => CATEGORIES.includes(x));
  c.sts = (c.sts || []).filter(x => STATUSES.includes(x));
  c.orgs = (c.orgs || []).filter(x => AGENCY_GROUPS.includes(x)); // 기관 묶음 (React에서 추가)
  return c;
}

/** 내 조건 저장 → 저장된 값 */
export async function saveConditions(conditions) {
  const { birthYear, region, exp, biz, cats, sts, orgs } = conditions;
  writeJSON(STORAGE_KEYS.conditions, { age: birthYear, region, exp, biz, cats, sts, orgs });
  return conditions;
}
