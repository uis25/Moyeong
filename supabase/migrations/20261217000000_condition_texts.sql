-- 내 조건과 비교: 공고 자격 문장에서 네 조건(연령·지역·영농경력·농업경영체 등록)을 원문 그대로 뽑은 문장
-- Supabase 대시보드 > SQL Editor 에 붙여 넣고 Run (한 번만). 기존 칸·데이터는 그대로 두고 칸 하나만 추가합니다.
-- 형식: {"age": [...], "region": [...], "exp": [...], "biz": [...]} — 공고에 없는 조건은 빈 배열, 네 조건이 모두 없는 정책은 null
-- "[...]"로 시작하는 문장은 원문의 전형·과정 이름을 앞에 붙인 것 (docs/differences.md 40번)
begin;
alter table public.policies add column if not exists condition_texts jsonb;
update public.policies set condition_texts = '{"age":["만 18세 이상~만 40세 미만(1985~2008년도 출생자)"],"region":[],"exp":["독립 영농경력 3년 이하"],"biz":[]}'::jsonb where id = 'mafra-young-farmer-settlement';
update public.policies set condition_texts = '{"age":["19세 이상 45세 이하(1981.1.1.~2007.12.31. 출생자)"],"region":["지원대상: 3년 이상 제주도에 주소를 두고 거주하면서 신규 또는 부모의 농업을 승계하여 농업에 종사하는 19세 이상 45세 이하(1981.1.1.~2007.12.31. 출생자)인 청년농업인"],"exp":[],"biz":[]}'::jsonb where id = 'jeju-youth-farmer-incubating-2026';
update public.policies set condition_texts = '{"age":["지원대상 : 청년후계농(우선순위), 2030세대, 후계농, 귀농인, 일반농"],"region":[],"exp":[],"biz":[]}'::jsonb where id = 'krc-farmland-bank-young-farmer';
update public.policies set condition_texts = '{"age":["사업 시행연도 기준 18세～49세(1976~2008년도 출생자)"],"region":["라. 거주지: 사업 신청하는 시·군·특광역시에 실제 거주(주민등록 포함)"],"exp":["영농에 종사한 경력이 없거나 10년 미만"],"biz":[]}'::jsonb where id = 'jeju-si-successor-farmer-loan-2026';
update public.policies set condition_texts = '{"age":["19세 이상 45세 이하 청년농업인 (1981. 1. 1. ~ 2007. 12. 31. 출생자)"],"region":["신청대상: 도내 청년농업인, 4-H회원 및 후계농업경영인","* 청년농업인: 3년이상 제주특별자치도에 주소를 두고 거주하면서 신규 또는 부모의 농업을 승계하여 영농에 종사하는 19세 이상 45세 이하 청년농업인 (1981. 1. 1. ~ 2007. 12. 31. 출생자)"],"exp":[],"biz":[]}'::jsonb where id = 'jeju-dongbu-young-farmer-studygroup-2026';
update public.policies set condition_texts = '{"age":[],"region":["교육대상: 농촌융복합사업에 관심이 있는 관내 농업인 (* 경영체등록 확인)"],"exp":[],"biz":["경영체등록 확인"]}'::jsonb where id = 'jeju-dongbu-rural-startup-school-2026';
update public.policies set condition_texts = '{"age":["[청년농CEO 과정] 만 40세 미만(87년 1월 1일 이후출생)"],"region":[],"exp":["[일반전형] 5년(60개월) 이상의 영농경력","[특별전형] 3년(36개월) 이상 영농경력"],"biz":["[청년농CEO 과정] 농업경영체 등록한 자 또는 농업인 확인서 발급이 가능한자"]}'::jsonb where id = 'jeju-agri-meister-college-2027';
update public.policies set condition_texts = '{"age":["19세 이상 45세 이하인 농업인 (1980. 1. 1. ~ 2007. 12. 31. 출생자)"],"region":["교육인원: (도내) 청년농업인 20명(선착순 모집)","* 청년농업인: 3년이상 제주특별자치도에 주소를 두고 거주하면서 신규 또는 부모님의 농업을 숭계하여 농업에 종사하는 19세 이상 45세 이하인 농업인 (1980. 1. 1. ~ 2007. 12. 31. 출생자)"],"exp":[],"biz":[]}'::jsonb where id = 'jeju-agri-youth-ceo-course-2026';
update public.policies set condition_texts = '{"age":["청년농업인(만18~39세)이 대표를 맡는"],"region":["농산업 기술 분야로 청년농업인(만18~39세)이 대표를 맡는 5인 이상의 창업(예정) 법인, 청년농업인 품목모임체* 등으로 공공기관 (농촌진흥청·농업기술원·농업기술센터 등) 개발 농업 R&D 기술을 활용하여 제주특별자치도에 창업을 추진하는 단체","* 창업예정인 법인의 경우 당해연도에 제주특별자치도에서 창업 완료해야 함."],"exp":[],"biz":[]}'::jsonb where id = 'jeju-agri-youth-rnd-startup-2026';
update public.policies set condition_texts = '{"age":["1월 1일 기준 18세 이상 ~ 39세 이하","(주민등록상 ’86. 1. 2. ~ ’08. 1. 1. 출생자)"],"region":[],"exp":[],"biz":[]}'::jsonb where id = 'smartfarm-youth-incubator-9th-2026';
update public.policies set condition_texts = '{"age":["2026년 기준 1월 1일 기준 18세 이상(주민등록상 ’08. 1. 1. 포함 이전 출생자)"],"region":[],"exp":[],"biz":[]}'::jsonb where id = 'smartfarm-field-practice-pro-2026';
update public.policies set condition_texts = '{"age":[],"region":["서귀포(남원읍~서귀포시 동지역) 거주자 또는 농장소유자"],"exp":[],"biz":[]}'::jsonb where id = 'jeju-seogwipo-youth-field-consulting-2026';
update public.policies set condition_texts = '{"age":["만 40세 미만 청장년층 (* 귀농 여부 및 지역과 상관없이 지원 가능)"],"region":["- 농촌 이주 5년 이내 귀농인","- 만 40세 미만 청장년층 (* 귀농 여부 및 지역과 상관없이 지원 가능)","- 예비귀농인 (* 공인된 기관에서 실시한 귀농교육을 35시간 이상 이수하고 농어촌지역으로 이주계획이 구체적으로 확인되는 경우)"],"exp":[],"biz":["농업경영체 등록 5년 이내 신규농업인"]}'::jsonb where id = 'jeju-seogwipo-new-farmer-basic-2026';
update public.policies set condition_texts = '{"age":["만 40세 미만 청장년층"],"region":["교육대상: 관내 신규농업인 및 청년농업인 등 40명","- 농촌 이주 5년 이내 귀농인 또는 농업경영체 등록 5년 이내 신규농업인","- 1순위: 관내 신규농업인 및 청년농업인 등","- 2순위: 관내 관심 농업인","- 3순위: 관외 신규농업인 및 청년농업인 등"],"exp":[],"biz":["농업경영체 등록 5년 이내 신규농업인"]}'::jsonb where id = 'jeju-center-new-farmer-basic-tech-2026';
update public.policies set condition_texts = '{"age":[],"region":["교육대상: 관내(서귀포시 동지역~남원읍) 교육을 희망하는 농업인 30명"],"exp":[],"biz":[]}'::jsonb where id = 'jeju-seogwipo-smartfarm-basic-2026';
update public.policies set condition_texts = '{"age":[],"region":["대상 및 인원: 관내 농촌융복합사업자 및 교육희망자 30명"],"exp":[],"biz":[]}'::jsonb where id = 'jeju-seogwipo-rural-convergence-pro-2026';
update public.policies set condition_texts = '{"age":["만 18세 이상~만 40세 미만(1985~2008년도 출생자)"],"region":[],"exp":["독립 영농경력 3년 이하"],"biz":[]}'::jsonb where id = 'mafra-young-farmer-settlement-2026-1st';
update public.policies set condition_texts = '{"age":["만 40세 미만인 자"],"region":[],"exp":[],"biz":[]}'::jsonb where id = 'mafra-youth-startup-scholarship-2026-2h';
update public.policies set condition_texts = '{"age":[],"region":[],"exp":["비농업계 학교 출신 영농미개시 예비농업인"],"biz":[]}'::jsonb where id = 'mafra-pre-farmer-mentoring-pilot-2026';
update public.policies set condition_texts = '{"age":[],"region":["지역균형전형 경상권(경북‧경남‧대구‧부산‧울산), 충청권(충북‧충남‧대전‧세종), 강원, 제주 지역 소재 고교 졸업(예정)자"],"exp":[],"biz":[]}'::jsonb where id = 'korea-af-univ-2027-admission';
update public.policies set condition_texts = '{"age":["만 18세 이상 34세 이하"],"region":[],"exp":[],"biz":[]}'::jsonb where id = 'mafra-gatsaeng-internship-2026';
update public.policies set condition_texts = '{"age":["만 19세~45세 청년농업인 (1981.1.1.~2007.12.31. 출생)"],"region":["제주시에 주소를 두고 거주하며 농업경영체를 등록한 만 19세~45세 청년농업인 (1981.1.1.~2007.12.31. 출생)"],"exp":[],"biz":["농업경영체를 등록한"]}'::jsonb where id = 'jeju-si-youth-farmland-rent-2026-h1';
update public.policies set condition_texts = '{"age":[],"region":["제주특별자치도에 주소를 둔 농업인(단체) 및 법인"],"exp":[],"biz":[]}'::jsonb where id = 'jeju-agri-tech-pilot-2026-5th';
update public.policies set condition_texts = '{"age":[],"region":["교육을 희망하는 관내 농업인 (선착순 50명)"],"exp":[],"biz":[]}'::jsonb where id = 'jeju-seogwipo-new-mandarin-variety-edu-2026';
update public.policies set condition_texts = '{"age":[],"region":["교육을 희망하는 관내 농업인 (과정별 100명)"],"exp":[],"biz":[]}'::jsonb where id = 'jeju-seogwipo-citrus-core-tech-edu-2026';
update public.policies set condition_texts = '{"age":[],"region":["교육을 희망하는 관내 농업인 (20명)"],"exp":[],"biz":[]}'::jsonb where id = 'jeju-seogwipo-chatgpt-edu-2026';
update public.policies set condition_texts = '{"age":[],"region":["제주농업기술센터 관내 현장 컨설팅을 희망하는 농업경영주"],"exp":[],"biz":[]}'::jsonb where id = 'jeju-center-farmwork-safety-consulting-2026';
update public.policies set condition_texts = '{"age":[],"region":["농업·임업·축산업·수산업을 주업으로 하는 도내 농어가와 생산자단체"],"exp":[],"biz":[]}'::jsonb where id = 'jeju-rural-development-fund-loan-2026-h2';
update public.policies set condition_texts = '{"age":[],"region":["신청연도 1월 1일 기준 3년 이상 도내 거주"],"exp":[],"biz":["농업경영정보 2년 이상 계속 등록하고 실제 영농에 종사"]}'::jsonb where id = 'jeju-farmer-allowance-2026';
update public.policies set condition_texts = '{"age":["만 20세 이상 80세 미만 여성 (1946~2005년 출생)"],"region":["도내 거주 만 20세 이상 80세 미만 여성 (1946~2005년 출생)"],"exp":[],"biz":["농업경영체 경영주 등록"]}'::jsonb where id = 'jeju-women-farmer-voucher-2026';
update public.policies set condition_texts = '{"age":[],"region":["대상 및 인원: 관내 농촌융복합사업자 및 교육희망자 50명"],"exp":[],"biz":[]}'::jsonb where id = 'jeju-seogwipo-rural-convergence-basic-2026';
update public.policies set condition_texts = '{"age":["만 40세 미만 청장년층 (귀농 여부 및 지역과 상관없이 지원 가능)","* 최초 공고 인원 미달 시 만 49세 미만으로 확대 가능"],"region":["농촌 이주 5년 이내 귀농인","* 최초 공고 인원 미달 시 농촌 이주 7년 이내 귀농인으로 확대 가능","만 40세 미만 청장년층 (귀농 여부 및 지역과 상관없이 지원 가능)","예비귀농인(공인된 기관에서 실시한 귀농교육을 35시간 이상 이수하고 농어촌지역으로 이주계획이 구체적으로 확인되는 경우)"],"exp":[],"biz":["농업경영체 등록 5년 이내 신규농업인"]}'::jsonb where id = 'jeju-seogwipo-new-farmer-field-practice-2026';
commit;
