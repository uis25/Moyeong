// 상단 제목 영역 (캐릭터 · 제목 · 홈 화면 CTA 버튼)
// 홈은 서비스 소개 문구, 다른 화면은 지금 있는 메뉴 이름과 설명 한 줄
// 모바일: 홈은 제목과 CTA 버튼을 같은 너비로 묶고, 다른 화면은 제목 오른쪽에 '이용 가이드' 버튼 + 짧은 설명 (docs/differences.md 48번)
import heroCharacter from "../../assets/hero-character.png";
import Button from "../../components/Button";
import { PAGE_HEADINGS, PAGE_GUIDES } from "../../constants/navigation";
import useMobile from "../../hooks/useMobile";
import { useApp } from "../../app/AppContext";

export default function Hero() {
  const { view, heroCta, mobileGuides, toggleGuide } = useApp();
  const mobile = useMobile();
  const page = view != "home" && PAGE_HEADINGS[view];
  const cta = <Button className="herocta" id="herocta" onClick={e => { e.preventDefault(); heroCta() }}>나에게 맞는 정책 모아보기<span className="arr" aria-hidden="true">→</span></Button>;
  const char = <img className="herochar" src={heroCharacter} alt="밀짚모자를 쓰고 손을 흔드는 밭모영 캐릭터" width="180" />;

  if (mobile) {
    const guideOpen = mobileGuides.includes(view); // 모바일은 처음엔 닫혀 있음
    return <header className="hero"><div className="w">
      {char}
      {page
        ? <>
          <div className="herohead"><h1 className="pageh">{page[0]}</h1>
            {PAGE_GUIDES[view] ? <button type="button" id="guidepill" className="guidepill" aria-expanded={guideOpen} onClick={() => toggleGuide(guideOpen)}>이용 가이드</button> : null}
          </div>
          <p className="herosub">{page[2] || page[1]}</p>
        </>
        : <div className="herotxt"><h1>제주 청년농 지원사업,<br />내 상황에 맞는 것만 <span className="tang">딱!</span></h1>{cta}</div>}
    </div></header>;
  }
  return <header className="hero"><div className="w">
    {char}
    {page
      ? <><h1 className="pageh">{page[0]}</h1><p className="herosub">{page[1]}</p></>
      : <h1>제주 청년농 지원사업,<br />내 상황에 맞는 것만 <span className="tang">딱!</span></h1>}
    {cta}
  </div></header>;
}
