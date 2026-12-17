// 내 조건과 비교 표: 조건마다 [조건 | 공고 내용(원문) | 내 조건 | 일치 배지] (docs/differences.md 40번)
// 공고 내용은 공고 자격 문장에서 네 조건을 원문 그대로 뽑은 것 (policies.condition_texts).
// 판정은 원문으로 만든 판정 규칙(conditionRules) 기준. "확인 필요"면 내 조건 아래에 짧은 이유 (상자·여백 변화 없이 글자 한 줄, 41번). 스타일: ConditionCompare.css
import Badge from "../../components/Badge";
import { ELIGIBILITY_LABELS, CHECK_LABELS, EXPERIENCE_LABELS, BUSINESS_OPTIONS } from "../../constants/conditions";
import { useApp } from "../../app/AppContext";
import "./ConditionCompare.css";

/** 비교 칸 순서 = evaluate()의 checks 순서 (연령 · 지역 · 영농경력 · 농업경영체 등록) */
const KEYS = ["age", "region", "exp", "biz"];

/** 내가 입력한 조건을 글자로 (입력하지 않았으면 null) */
function myValue(key, c) {
  if (key == "age") return c.birthYear !== "" ? `${c.birthYear}년생` : null;
  if (key == "region") return c.region || null;
  if (key == "exp") return c.exp !== "" ? EXPERIENCE_LABELS[+c.exp] : null;
  return c.biz !== "" ? BUSINESS_OPTIONS.find(([v]) => v == c.biz)?.[1] ?? null : null;
}

export default function ConditionCompare({ item }) {
  const { conditions } = useApp();
  const texts = item.p.conditionTexts || {};
  return <table className="cmp cmp4">
    <thead><tr><th scope="col">조건</th><th scope="col">공고 내용</th><th scope="col">내 조건</th><th scope="col">비교</th></tr></thead>
    <tbody>{item.e.checks.map(([name, result, reason], i) => {
      const notice = texts[KEYS[i]] || [], mine = myValue(KEYS[i], conditions);
      return <tr key={name}>
        <th scope="row">{name}</th>
        <td data-label="공고 내용">{notice.length ? notice.map((t, j) => <div key={j}>{t}</div>) : <span className="meta">공고에 명시 없음</span>}</td>
        <td data-label="내 조건">{mine ?? <span className="meta">입력 안 함</span>}{reason ? <div className="meta">{reason}</div> : null}</td>
        <td><Badge variant={ELIGIBILITY_LABELS[result][1]}>{CHECK_LABELS[result]}</Badge></td>
      </tr>;
    })}</tbody>
  </table>;
}
