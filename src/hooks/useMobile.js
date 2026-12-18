// 모바일 화면(720px 이하)인지. 화면 너비가 바뀌면 다시 그림
// 모바일 전용 요소(하단 탭 · 조건 시트 · 상세 화면 등)는 이 값으로만 그려서, 넓은 화면의 DOM은 그대로 둠 (docs/differences.md 48번)
import { useSyncExternalStore } from "react";

const mq = window.matchMedia ? window.matchMedia("(max-width:720px)") : null;
const subscribe = f => { if (!mq) return () => {}; mq.addEventListener("change", f); return () => mq.removeEventListener("change", f) };
const get = () => !!mq?.matches;

export const isMobileNow = get;

export default function useMobile() {
  return useSyncExternalStore(subscribe, get);
}
