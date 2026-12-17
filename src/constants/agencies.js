// 정책을 올린 기관 묶음 (내 조건의 '기관' 필터 · 카드 위 기관 배지, docs/differences.md 43번)
// 정책의 기관 이름(organization)은 팀 이름까지 원문 그대로 두고, 주관 기관 기준으로 묶음을 정함
// 예: "농림축산식품부 · 제주시·서귀포시 접수" → 농림축산식품부 (주관), "…서귀포농업기술센터 농촌자원팀" → 서귀포농업기술센터

export const OTHER_AGENCY = "기타";

/** [묶음 이름, 기관 이름 규칙] — 위에서부터 처음 맞는 묶음. 필터 칩도 이 순서 (중앙 → 도 → 시 → 농업기술원·센터 → 기타) */
const AGENCY_RULES = [
  ["농림축산식품부", /^농림축산식품부/],
  [OTHER_AGENCY, /^(한국농어촌공사|한국농업기술진흥원|국립한국농수산대학교)/],
  ["서귀포농업기술센터", /서귀포농업기술센터/],
  ["제주농업기술센터", /제주농업기술센터/],
  ["동부농업기술센터", /동부농업기술센터/],
  ["서부농업기술센터", /서부농업기술센터/],
  ["제주특별자치도농업기술원", /농업기술원/],
  ["제주시", /^제주시/],
  ["서귀포시", /^서귀포시/],
  ["제주특별자치도", /^제주특별자치도/],
];

/** 필터 칩 순서 */
export const AGENCY_GROUPS = ["농림축산식품부", "제주특별자치도", "제주시", "서귀포시", "제주특별자치도농업기술원", "제주농업기술센터", "서귀포농업기술센터", "동부농업기술센터", "서부농업기술센터", OTHER_AGENCY];

/** 기관 이름 → 묶음 이름 (어디에도 안 맞으면 기타) */
export function agencyGroup(organization) {
  return AGENCY_RULES.find(([, re]) => re.test(organization || ""))?.[0] ?? OTHER_AGENCY;
}

/** 카드 위 기관 배지 글자: 묶음 이름. 기타 묶음이면 '기타' 대신 실제 기관 이름(· 앞부분) */
export function agencyLabel(organization) {
  const g = agencyGroup(organization);
  return g == OTHER_AGENCY ? (organization || "").split(" · ")[0] : g;
}
