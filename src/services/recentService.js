// 최근 본 정책 (정책 id 배열, 최근 본 것이 맨 앞, 최대 10개)
import { readJSON, writeJSON, STORAGE_KEYS } from "./storage";

export const RECENT_MAX = 10;

/** 최근 본 정책 id 목록 */
export async function getRecent() {
  const list = readJSON(STORAGE_KEYS.recent, []);
  return Array.isArray(list) ? list : [];
}

/** 본 정책을 맨 앞에 추가 (이미 있으면 맨 앞으로 옮김) → 바뀐 전체 목록 */
export async function addRecent(policyId) {
  const next = [policyId, ...(await getRecent()).filter(x => x != policyId)].slice(0, RECENT_MAX);
  writeJSON(STORAGE_KEYS.recent, next);
  return next;
}

/** 하나 지우기 → 바뀐 전체 목록 */
export async function removeRecent(policyId) {
  const next = (await getRecent()).filter(x => x != policyId);
  writeJSON(STORAGE_KEYS.recent, next);
  return next;
}

/** 전체 지우기 */
export async function clearRecent() {
  writeJSON(STORAGE_KEYS.recent, []);
  return [];
}
