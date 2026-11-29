// 신청 기록 진행 상태 칩 4개
// clearable: 같은 상태를 다시 누르면 기록 삭제 (정책 상세). 신청 기록 화면은 '기록 삭제' 버튼이 따로 있어 다시 눌러도 그대로 (docs/differences.md 35번)
import Chip from "../../components/Chip";
import { RECORD_STATUSES } from "../../constants/records";
import { useApp } from "../../app/AppContext";

export default function RecordChips({ policyId, clearable = true }) {
  const { records, toggleRecord } = useApp();
  return RECORD_STATUSES.map(s => <Chip key={s} pressed={records[policyId] == s}
    onClick={() => { if (clearable || records[policyId] != s) toggleRecord(policyId, s) }}>{s}</Chip>);
}
