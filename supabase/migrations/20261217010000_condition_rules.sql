-- 내 조건과 비교: 공고 원문(condition_texts)으로 만든 판정 규칙
-- Supabase 대시보드 > SQL Editor 에 붙여 넣고 Run (한 번만). 기존 칸·데이터는 그대로 두고 칸 하나만 추가합니다.
-- 형식은 src/utils/eligibility.js 맨 위 설명 참고. 규칙이 없는 조건은 "확인 필요" (docs/differences.md 41번)
begin;
alter table public.policies add column if not exists condition_rules jsonb;
update public.policies set condition_rules = '{"age":{"birth":["1985-01-01","2008-12-31"]},"exp":{"max":3,"independent":true}}'::jsonb where id = 'mafra-young-farmer-settlement';
update public.policies set condition_rules = '{"age":{"birth":["1981-01-01","2007-12-31"]},"region":{"allow":["제주시","서귀포시"],"note":"3년 이상 거주 조건이 있어요"}}'::jsonb where id = 'jeju-youth-farmer-incubating-2026';
update public.policies set condition_rules = '{"age":{"note":"여러 지원대상 중 하나예요"}}'::jsonb where id = 'krc-farmland-bank-young-farmer';
update public.policies set condition_rules = '{"age":{"birth":["1976-01-01","2008-12-31"]},"region":{"allow":["제주시","서귀포시"],"note":"신청하는 시에 거주해야 해요"},"exp":{"max":9.99}}'::jsonb where id = 'jeju-si-successor-farmer-loan-2026';
update public.policies set condition_rules = '{"age":{"birth":["1981-01-01","2007-12-31"]},"region":{"allow":["제주시","서귀포시"],"note":"3년 이상 거주 조건이 있어요"}}'::jsonb where id = 'jeju-dongbu-young-farmer-studygroup-2026';
update public.policies set condition_rules = '{"region":{"allow":["제주시","서귀포시"],"note":"동부농업기술센터 관내만 해당돼요"},"biz":{"required":true}}'::jsonb where id = 'jeju-dongbu-rural-startup-school-2026';
update public.policies set condition_rules = '{"age":{"birth":["1987-01-01",null],"alt":true},"exp":{"min":3,"alt":true},"biz":{"required":true,"alt":true}}'::jsonb where id = 'jeju-agri-meister-college-2027';
update public.policies set condition_rules = '{"age":{"birth":["1980-01-01","2007-12-31"]},"region":{"allow":["제주시","서귀포시"],"note":"3년 이상 거주 조건이 있어요"}}'::jsonb where id = 'jeju-agri-youth-ceo-course-2026';
update public.policies set condition_rules = '{"age":{"min":18,"max":39},"region":{"allow":["제주시","서귀포시"]}}'::jsonb where id = 'jeju-agri-youth-rnd-startup-2026';
update public.policies set condition_rules = '{"age":{"birth":["1986-01-02","2008-01-01"]}}'::jsonb where id = 'smartfarm-youth-incubator-9th-2026';
update public.policies set condition_rules = '{"age":{"birth":[null,"2008-01-01"]}}'::jsonb where id = 'smartfarm-field-practice-pro-2026';
update public.policies set condition_rules = '{"region":{"note":"서귀포 일부 지역 거주자나 농장 소유자만 해당돼요"}}'::jsonb where id = 'jeju-seogwipo-youth-field-consulting-2026';
update public.policies set condition_rules = '{"age":{"max":39,"alt":true},"region":{"note":"여러 조건 중 하나만 맞으면 돼요"},"biz":{"required":true,"alt":true,"note":"등록 5년 이내만 해당돼요"}}'::jsonb where id = 'jeju-seogwipo-new-farmer-basic-2026';
update public.policies set condition_rules = '{"age":{"max":39,"alt":true},"region":{},"biz":{"required":true,"alt":true,"note":"등록 5년 이내만 해당돼요"}}'::jsonb where id = 'jeju-center-new-farmer-basic-tech-2026';
update public.policies set condition_rules = '{"region":{"allow":["서귀포시"],"note":"서귀포시 동지역~남원읍만 해당돼요"}}'::jsonb where id = 'jeju-seogwipo-smartfarm-basic-2026';
update public.policies set condition_rules = '{"region":{"allow":["서귀포시"],"note":"서귀포시 동지역~남원읍만 해당돼요"}}'::jsonb where id = 'jeju-seogwipo-rural-convergence-pro-2026';
update public.policies set condition_rules = '{"age":{"birth":["1985-01-01","2008-12-31"]},"exp":{"max":3,"independent":true}}'::jsonb where id = 'mafra-young-farmer-settlement-2026-1st';
update public.policies set condition_rules = '{"age":{"max":39}}'::jsonb where id = 'mafra-youth-startup-scholarship-2026-2h';
update public.policies set condition_rules = '{"exp":{"max":0}}'::jsonb where id = 'mafra-pre-farmer-mentoring-pilot-2026';
update public.policies set condition_rules = '{"region":{"note":"지역균형전형에만 해당하는 조건이에요"}}'::jsonb where id = 'korea-af-univ-2027-admission';
update public.policies set condition_rules = '{"age":{"min":18,"max":34}}'::jsonb where id = 'mafra-gatsaeng-internship-2026';
update public.policies set condition_rules = '{"age":{"birth":["1981-01-01","2007-12-31"]},"region":{"allow":["제주시"]},"biz":{"required":true}}'::jsonb where id = 'jeju-si-youth-farmland-rent-2026-h1';
update public.policies set condition_rules = '{"region":{"allow":["제주시","서귀포시"]}}'::jsonb where id = 'jeju-agri-tech-pilot-2026-5th';
update public.policies set condition_rules = '{"region":{"allow":["서귀포시"],"note":"서귀포시 동지역~남원읍만 해당돼요"}}'::jsonb where id = 'jeju-seogwipo-new-mandarin-variety-edu-2026';
update public.policies set condition_rules = '{"region":{"allow":["서귀포시"],"note":"서귀포시 동지역~남원읍만 해당돼요"}}'::jsonb where id = 'jeju-seogwipo-citrus-core-tech-edu-2026';
update public.policies set condition_rules = '{"region":{"allow":["서귀포시"],"note":"서귀포시 동지역~남원읍만 해당돼요"}}'::jsonb where id = 'jeju-seogwipo-chatgpt-edu-2026';
update public.policies set condition_rules = '{"region":{"allow":["제주시","서귀포시"],"note":"제주농업기술센터 관내만 해당돼요"}}'::jsonb where id = 'jeju-center-farmwork-safety-consulting-2026';
update public.policies set condition_rules = '{"region":{"allow":["제주시","서귀포시"]}}'::jsonb where id = 'jeju-rural-development-fund-loan-2026-h2';
update public.policies set condition_rules = '{"region":{"allow":["제주시","서귀포시"],"note":"3년 이상 거주 조건이 있어요"},"biz":{"required":true,"note":"2년 이상 계속 등록해야 해요"}}'::jsonb where id = 'jeju-farmer-allowance-2026';
update public.policies set condition_rules = '{"age":{"birth":["1946-01-01","2005-12-31"]},"region":{"allow":["제주시","서귀포시"]},"biz":{"required":true,"note":"경영주로 등록해야 해요"}}'::jsonb where id = 'jeju-women-farmer-voucher-2026';
update public.policies set condition_rules = '{"region":{"allow":["서귀포시"],"note":"서귀포시 동지역~남원읍만 해당돼요"}}'::jsonb where id = 'jeju-seogwipo-rural-convergence-basic-2026';
update public.policies set condition_rules = '{"age":{"max":39,"alt":true},"region":{"note":"여러 조건 중 하나만 맞으면 돼요"},"biz":{"required":true,"alt":true,"note":"등록 5년 이내만 해당돼요"}}'::jsonb where id = 'jeju-seogwipo-new-farmer-field-practice-2026';
commit;
