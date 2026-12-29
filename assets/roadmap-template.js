(() => {
  'use strict';

  const compareTables = {
    'sample-o2-devices': {
      title: '저유량 산소 전달 기구 비교 · 비강 캐뉼라 vs 단순 안면마스크',
      columns: ['구분', '비강 캐뉼라 (Nasal Cannula)', '단순 안면마스크 (Simple Mask)'],
      linkedTopicIds: ['sample-o2-device'],
      rows: [
        ['권장 유량', '1 ~ 6 L/분 (4 L/분 초과 시 가습 고려)', '5 ~ 10 L/분 (반드시 5 L/분 이상 유지)'],
        ['예상 흡입산소농도(FiO₂)', '약 24 ~ 44% (환자 호흡 양상에 따라 변동)', '약 35 ~ 60%'],
        ['핵심 주의점', '귀 뒤·비공 점막 압박 욕창 및 건조 주의', '5 L/분 미만 시 호기 이산화탄소(CO₂) 재호흡 위험'],
        ['일상 편의성', '착용 중 식사·대화 가능', '식사·대화 시 일시 제거 필요 · 폐소공포감 확인']
      ]
    }
  };

  const units = [
    {
      id: 'starter-samples',
      shortTitle: '예시 · 사용법 가이드',
      semester: '나만의 전공 노트 시작하기 · 언제든 삭제 가능',
      title: '내 정리본 업로드 · 직접 작성 예시',
      summary: '본인이 정리한 마크다운(.md)·표(.csv) 파일을 업로드하거나 웹에서 직접 작성해 5단 노트·빈칸 가리기·감별 비교표·단서 플래시카드로 복습할 수 있습니다.',
      syllabusNote: '아래 2개의 예시 카드는 기능 확인용 데모입니다. 상단 [내 정리본 업로드] 또는 [+ 직접 작성]으로 본인 노트를 추가하고, 예시 카드는 언제든 삭제할 수 있습니다.',
      tracks: [
        { id: 'all', label: '전체' },
        { id: 'sample', label: '예시 카드' }
      ],
      topics: [
        {
          id: 'sample-vital-bp',
          isSample: true,
          track: 'sample',
          trackLabel: '예시 카드 · 삭제 가능',
          kind: 'quiz',
          title: '[예시] 활력징후 기초 · 동맥혈압 측정과 팔 높이(정수압) 원리',
          foundations: ['인체구조', '기본간호'],
          nextLink: '2학년 기본간호학 · 301호 첫 활력징후 실습 연계',
          clues: [
            '혈압 측정 전 최소 5분 안정(보행 직후 교감신경 활성으로 일시 상승)',
            '팔이 심장보다 아래로 내려가면 정수압 증가로 실제보다 높게 측정됨',
            '상완 둘레에 맞는 커프 선택 · 다리를 꼬지 않고 등을 지지한 자세 유지'
          ],
          studyNote: {
            normal: '동맥혈압은 심박출량과 말초혈관저항의 곱으로 유지되며, 정확한 기저치 비교를 위해 상완동맥을 심장(우심방) 높이에 맞춰 측정합니다.',
            mechanism: '보행·운동 직후에는 교감신경계 활성화로 심박수와 수축기 혈압이 일시 상승 / 팔을 심장보다 낮게 두면 중력에 의한 정수압이 더해져 가성 고혈압 수치 발생 / 너무 좁은 커프는 실제보다 높게 측정됨',
            assessment: '측정 직전 활동·카페인·통증 여부 확인 / 입원 기저 혈압·맥박과 비교 / 어지럼증·호흡곤란 동반 여부 확인',
            treatment: '비정상 수치 발견 시 즉시 단정하지 않고 자세·커프 크기·안정 여부를 점검한 뒤 재측정 및 담당 간호사·의료진 보고',
            nursing: '5분간 안정 후 다리를 꼬지 않고 발을 바닥에 평평히 두게 안내 / 팔을 심장 높이로 받쳐 지지 / 손목띠와 차트로 대상자를 정확히 대조 후 기록'
          },
          keywords: ['심장 높이', '정수압', '교감신경계', '5분간 안정', '가성 고혈압'],
          mistakeTip: '복도를 급히 걸어온 직후 바로 측정하거나 팔이 심장 아래로 처진 상태에서 재면 실제 안정 혈압보다 높게 기록될 수 있습니다.',
          prompt: '환자가 화장실에서 방금 걸어 돌아와 숨을 고르고 있습니다. 혈압 측정 전 가장 적절한 간호 판단은?',
          options: [
            {
              text: '방금 움직인 상황을 확인하고 약 5분간 편안히 쉬게 한 뒤, 팔을 심장 높이로 지지하고 다리를 꼬지 않은 자세에서 측정한다.',
              correct: true,
              rationale: '활동 직후 교감신경 반응과 팔 위치에 따른 정수압 오차를 배제해야 입원 기저치와 정확히 비교할 수 있습니다.'
            },
            {
              text: '시간 절약을 위해 서 있는 상태에서 즉시 혈압을 측정해 기록한다.',
              correct: false,
              rationale: '활동 직후 기립 측정은 안정 시 혈압을 반영하지 못합니다.'
            },
            {
              text: '팔을 침상 아래로 길게 늘어뜨리게 하여 혈류를 모은 뒤 측정한다.',
              correct: false,
              rationale: '팔이 심장보다 낮으면 정수압 때문에 실제보다 높게 측정됩니다.'
            }
          ],
          takeaway: '정확한 혈압 측정 → ① 활동 후 5분 안정 ② 팔을 심장 높이로 지지(정수압 오차 차단) ③ 다리 꼬지 않기·적정 커프 크기.',
          shineCase: { key: 'vital', room: 'adult', label: '301호 일반 병실 · 첫 활력징후 측정 실습' }
        },
        {
          id: 'sample-o2-device',
          isSample: true,
          track: 'sample',
          trackLabel: '예시 카드 · 삭제 가능',
          kind: 'recall',
          compareId: 'sample-o2-devices',
          title: '[예시] 산소 전달 기구 비교 · 비강 캐뉼라 vs 단순 안면마스크',
          foundations: ['기본간호'],
          nextLink: '2학년 기본간호학 · 비강 캐뉼라 산소요법 실습 연계',
          clues: [
            '비강 캐뉼라: 1~6 L/분 저유량 · 식사/대화 가능 · 귀 뒤 피부 압박 사정',
            '단순 안면마스크: 반드시 5 L/분 이상 유지(호기 CO₂ 재호흡 방지)',
            '마크다운(.md) 표를 업로드하면 아래처럼 vs 감별 비교표가 자동 생성됩니다'
          ],
          studyNote: {
            normal: '저유량 산소 전달 기구는 실내 공기와 혼합되어 환자의 일회호흡량·호흡수에 따라 실제 흡입산소농도(FiO₂)가 달라집니다.',
            mechanism: '비강 캐뉼라는 1~6 L/분 범위에서 간편하게 산소를 공급하나 고유량 시 비점막 건조 유발 / 단순 안면마스크는 유량이 5 L/분 미만이면 마스크 내부의 호기 이산화탄소가 빠져나가지 못해 CO₂ 재호흡 발생',
            assessment: '처방 유량(L/분)과 유량계 볼 중심 위치, 튜브 꺾임·연결 분리 여부, 귀 뒤·뺨·콧구멍 주변 피부 발적·압박 손상, SpO₂ 및 호흡 양상',
            treatment: '처방된 기구와 유량 유지 / 4 L/분 초과 비강 캐뉼라 시 가습병 연결 확인 / 단순 마스크는 최소 5 L/분 이상 유지',
            nursing: '귀 뒤 압박 부위에 거즈·패드 덧대기 및 정기 피부 사정 / 화기·인화성 물질 안전 교육 / 환자가 임의로 유량계를 조절하지 않도록 안내'
          },
          keywords: ['1~6 L/분', '5 L/분 이상', 'CO₂ 재호흡', '귀 뒤 압박', 'FiO₂'],
          mistakeTip: '단순 안면마스크의 산소 유량을 2~3 L/분으로 낮추면 마스크 안에 내쉰 이산화탄소가 고여 재호흡 위험이 생기므로 최소 5 L/분 이상을 유지합니다.',
          prompt: '비강 캐뉼라 착용 환자에서 꼭 확인해야 할 피부·연결 안전 포인트와, 단순 안면마스크를 5 L/분 이상으로 유지해야 하는 이유를 떠올려 보세요.',
          takeaway: '비강 캐뉼라(1~6 L/분 · 귀 뒤 압박/점막 건조·연결 확인) vs 단순 안면마스크(5~10 L/분 · 5 L/분 미만 시 CO₂ 재호흡 주의).',
          points: [
            { axis: '피부·안전 사정', text: '비강 캐뉼라 줄이 닿는 귀 뒤와 비공 피부를 주기적으로 살피고, 산소 주변 화기 안전을 교육합니다.' },
            { axis: '기구별 최소 유량', text: '단순 안면마스크는 호기 가스 배출을 위해 반드시 분당 5 L 이상의 유량을 유지합니다.' }
          ],
          shineCase: { key: 'oxygen', room: 'adult', label: '301호 일반 병실 · 산소요법 전 확인 실습' }
        }
      ]
    },
    {
      id: 'basic-science',
      shortTitle: '1·2학년 기초간호과학',
      semester: '인체구조와 기능 · 병태생리학 · 약리기전과 효과',
      title: '기초간호과학 내 정리 노트',
      summary: '인체구조와 기능, 병태생리학, 약리기전과 효과, 기본간호학 정리본을 업로드하거나 직접 작성해 두면 3·4학년 임상 과목과 연결해 복습할 수 있습니다.',
      syllabusNote: '상단 [내 정리본 업로드] 또는 [+ 직접 작성]에서 이 단원을 선택해 본인만의 질환·약리 카드를 채워 보세요.',
      tracks: [{ id: 'all', label: '전체' }],
      topics: []
    },
    {
      id: 'clinical-major',
      shortTitle: '3학년 임상전공 (성인·아동·노인·여성)',
      semester: '성인건강간호학 · 아동 · 노인 · 여성 · 간호관리',
      title: '3학년 임상 전공 내 정리 노트',
      summary: '각 질환별 기전·증상·치료·간호중재와 헷갈리는 질환 vs 비교표를 직접 업로드해 시험 전 단서 플래시카드로 빠르게 인출해 보세요.',
      syllabusNote: '마크다운(.md) 파일에 {{핵심용어}}와 마크다운 표를 적어 올리면 빈칸 가리기와 vs 비교표가 자동으로 만들어집니다.',
      tracks: [{ id: 'all', label: '전체' }],
      topics: []
    },
    {
      id: 'senior-integrated',
      shortTitle: '4학년 통합 · 소통·정보·지역·정신',
      semester: '정신 · 지역사회 · 간호정보 · 연구·윤리 · 통합간호실습',
      title: '4학년 통합 · 의사소통 · 간호정보 내 정리 노트',
      summary: '치료적 의사소통, 건강교육, 간호정보학, 정신·지역사회·통합간호실습 정리본을 모아 두는 단원입니다.',
      syllabusNote: '단원 이름은 업로드 파일의 unit: 항목으로 자유롭게 새 단원을 추가할 수도 있습니다.',
      tracks: [{ id: 'all', label: '전체' }],
      topics: []
    }
  ];

  const upcomingUnits = [
    {
      title: '내 마크다운(.md) / 표(.csv) 자유 단원 추가',
      meta: '본인 기기 저장 · 외부 전송 없음',
      detail: '업로드 파일의 unit 항목에 원하는 과목·단원명을 적으면 왼쪽 트리에 새 단원이 자동으로 만들어집니다.'
    }
  ];

  const roadmapStages = [
    {
      id: 'y1',
      year: 1,
      label: '1학년',
      sub: '관악 · 전공 입문 · 인체구조1',
      badge: '기초 입문',
      status: 'base',
      homeGreeting: '1학년에서는 인간과 건강, 간호학 입문, 인체구조와 기능 1로 전공의 큰 틀을 잡습니다.',
      speech: '1학년(관악캠퍼스)은 간호학의 관점과 인체 기초 생리를 익히는 출발점입니다. 과목을 눌러 2·3·4학년 과목과의 연결을 확인하고 내 정리본을 차곡차곡 모아 보세요.',
      action: { type: 'unit', unitId: 'basic-science', label: '기초간호과학 노트 열기 →' },
      secondaryAction: { type: 'curriculum', grade: 2, label: '2학년 기본간호학 실습 미리 보기' }
    },
    {
      id: 'y2',
      year: 2,
      label: '2학년',
      sub: '기본간호 · 병태 · 약리 · 소통 · 정보학',
      badge: '가상실습',
      status: 'ready',
      homeGreeting: '관악에서 기초간호과학 이론을 다지고, 연건 본관 3층(301·305·308호) 대면 실습 전 핵심 술기 흐름을 예습해 보세요.',
      speech: '2학년은 인체구조2·병태생리·약리·기본간호·소통·정보학을 다지는 시기입니다. 3층 실습실 가상실습으로 대면 실습을 예습하고 본인 정리 노트를 업로드해 보세요.',
      action: { type: 'curriculum', grade: 2, label: '기본간호학 가상실습 열기 →' },
      secondaryAction: { type: 'unit', unitId: 'basic-science', label: '내 기초간호과학 노트 →' }
    },
    {
      id: 'y3-1',
      year: 3,
      term: '3-1',
      label: '3학년 1학기',
      sub: '성인1 · 아동 · 노인 시작',
      badge: '내 노트 학습',
      status: 'active',
      homeGreeting: '직접 정리한 질환별 노트를 업로드해 5단 노트·빈칸 가리기·vs 비교표·단서 플래시카드로 복습해 보세요.',
      speech: '3-1에는 성인건강간호학1·아동·노인이 본격 시작됩니다. 내가 정리한 `.md`나 `.csv` 파일을 업로드하면 질환별 검색과 단서 플래시카드가 자동으로 만들어집니다.',
      action: { type: 'unit', unitId: 'clinical-major', label: '3학년 전공 노트 열기 →' },
      secondaryAction: { type: 'unit', unitId: 'starter-samples', label: '업로드 예시 보기 →' }
    },
    {
      id: 'y3-2',
      year: 3,
      term: '3-2',
      label: '3학년 2학기',
      sub: '성인2 · 여성 · 아동실습 · 관리',
      badge: '내 노트 학습',
      status: 'active',
      homeGreeting: '성인2·여성·아동실습·간호관리학 정리본도 원하는 단원명으로 자유롭게 추가해 복습할 수 있습니다.',
      speech: '3-2 과목도 마크다운 업로드나 웹 직접 작성으로 새 단원을 만들어 체계적으로 관리해 보세요.',
      action: { type: 'unit', unitId: 'clinical-major', label: '3학년 전공 노트 열기 →' }
    },
    {
      id: 'y4',
      year: 4,
      label: '4학년',
      sub: '정신 · 지역사회 · 연구·윤리 · 통합실습',
      badge: '통합 정리',
      status: 'active',
      homeGreeting: '통합간호실습과 국시·전공 복습을 위해 모아 둔 내 정리본을 전체 단서 플래시카드와 오답노트로 점검해 보세요.',
      speech: '4학년은 전 영역을 종합하는 시기입니다. 디브리핑 기록철의 [다시 볼 개념 노트]에 헷갈리는 질환만 모아 복습해 보세요.',
      action: { type: 'unit', unitId: 'senior-integrated', label: '4학년 통합 노트 열기 →' }
    }
  ];

  const roadmapYears = [
    {
      year: 1,
      stageId: 'y1',
      label: '1학년',
      sub: '관악 · 전공 입문 · 인체 기초',
      badge: '기초 단계',
      status: 'base',
      semesters: [
        {
          id: '1-1',
          label: '1-1',
          stageId: 'y1',
          courses: [
            {
              id: 'human-health',
              name: '인간과 건강',
              leadsTo: ['fund-nursing', 'health-edu', 'community'],
              guide: '인간의 건강 개념과 생애주기·건강결정요인을 통합적으로 바라보는 1-1 출발 과목입니다. 2학년 기본간호학·보건커뮤니케이션과 4학년 지역사회간호학으로 이어집니다.'
            }
          ]
        },
        {
          id: '1-2',
          label: '1-2',
          stageId: 'y1',
          courses: [
            {
              id: 'intro-nursing',
              name: '간호학 입문',
              leadsTo: ['fund-nursing', 'research', 'ethics'],
              guide: '간호전문직의 역할과 전인간호 관점을 배우는 과목입니다. 2학년 기본간호학과 4학년 간호연구·간호윤리로 연결됩니다.'
            },
            {
              id: 'anatomy-1',
              name: '인체구조와 기능 1',
              availability: 'study',
              leadsTo: ['anatomy-2', 'patho-1', 'patho-2', 'adult1', 'child', 'elder'],
              guide: '인체의 기본 구조와 정상 생리를 다지는 과목입니다. 본인 정리본을 업로드해 두면 2학년 병태생리학과 3학년 임상 질환 복습 때 큰 도움이 됩니다.',
              unitId: 'basic-science'
            }
          ]
        }
      ]
    },
    {
      year: 2,
      stageId: 'y2',
      label: '2학년',
      sub: '관악 기초 · 연건 본관 3층 실습',
      badge: '가상실습',
      status: 'ready',
      semesters: [
        {
          id: '2-1',
          label: '2-1',
          stageId: 'y2',
          courses: [
            {
              id: 'anatomy-2',
              name: '인체구조와 기능 2',
              availability: 'study',
              prereqs: ['anatomy-1'],
              leadsTo: ['patho-1', 'patho-2', 'adult1', 'child', 'elder', 'adult2', 'women'],
              guide: '계통별 정상 생리를 완성하는 과목입니다. 각 질환 정리 노트의 [1. 정상 구조·생리] 칸에 핵심 내용을 연결해 정리해 보세요.',
              unitId: 'basic-science'
            },
            {
              id: 'patho-1',
              name: '병태생리학 1',
              availability: 'study',
              prereqs: ['anatomy-1', 'anatomy-2'],
              leadsTo: ['patho-2', 'pharm', 'adult1', 'child', 'elder', 'adult2'],
              guide: '주요 계통의 질환 발생 기전을 다루며 3학년 임상간호학 전반의 핵심 뼈대가 됩니다. 내 정리본을 업로드해 기전 중심으로 복습해 보세요.',
              unitId: 'basic-science'
            },
            {
              id: 'nursing-stat',
              name: '간호통계학',
              leadsTo: ['informatics', 'research'],
              guide: '임상 지표와 연구 데이터 해석 기초를 다지며 간호정보학 및 4학년 간호연구개론으로 이어집니다.'
            },
            {
              id: 'fund-nursing',
              name: '기본간호학',
              availability: 'practice',
              prereqs: ['human-health', 'intro-nursing'],
              leadsTo: ['fund-prac', 'adult1', 'child', 'elder', 'adult2', 'integrated'],
              guide: '활력징후·투약 5 Rights·무균술·산소화·영양·통증 사정의 핵심 간호 원리를 배웁니다. 3층 실습실 가상 시나리오와 바로 연결됩니다.',
              action: { type: 'curriculum', grade: 2, label: '기본간호학 실습 열기 →' }
            },
            {
              id: 'fund-prac',
              name: '기본간호학실습',
              availability: 'practice',
              prereqs: ['fund-nursing'],
              leadsTo: ['adult1', 'elder', 'child-prac', 'women-mgmt-prac', 'integrated'],
              guide: '연건 본관 3층(305호·308호) 대면 실습 전, 연습 모드와 자가점검 모드로 절차 흐름과 임상 판단을 미리 점검해 보세요.',
              action: { type: 'curriculum', grade: 2, label: '기본간호학실습 열기 →' }
            }
          ]
        },
        {
          id: '2-2',
          label: '2-2',
          stageId: 'y2',
          courses: [
            {
              id: 'patho-2',
              name: '병태생리학 2',
              availability: 'study',
              prereqs: ['anatomy-1', 'anatomy-2', 'patho-1'],
              leadsTo: ['adult1', 'child', 'elder', 'adult2'],
              guide: '계통별 병태생리를 심화 학습하며 성인·아동·노인간호학 질환 이해와 직결됩니다.',
              unitId: 'basic-science'
            },
            {
              id: 'pharm',
              name: '약리기전과 효과',
              availability: 'study',
              prereqs: ['patho-1', 'fund-nursing'],
              leadsTo: ['adult1', 'child', 'elder', 'adult2', 'psych'],
              guide: '약물 기전·부작용·투약 전 확인 지표를 다루며, 각 질환 노트의 [4. 치료·주요 약물] 항목으로 정리하면 임상 과목 복습이 쉬워집니다.',
              unitId: 'basic-science'
            },
            {
              id: 'comm',
              name: '인간관계와 의사소통',
              availability: 'study',
              leadsTo: ['child', 'elder', 'women', 'psych', 'community'],
              guide: '치료적 의사소통과 공감적 면담 기초를 다루며 전 임상 실습의 대상자·보호자 소통으로 이어집니다.',
              unitId: 'senior-integrated'
            },
            {
              id: 'health-edu',
              name: '보건커뮤니케이션과 건강교육',
              availability: 'study',
              prereqs: ['human-health'],
              leadsTo: ['elder', 'women', 'community'],
              guide: '건강행동 변화 이론과 대상자 맞춤 건강교육 설계를 익히며 퇴원·지역사회 교육으로 연결됩니다.',
              unitId: 'senior-integrated'
            },
            {
              id: 'informatics',
              name: '간호정보학',
              availability: 'study',
              prereqs: ['nursing-stat'],
              leadsTo: ['adult1', 'mgmt', 'research', 'integrated'],
              guide: '전자의무기록(EMR), 임상 의사결정 지원, 간호 데이터 활용과 환자 정보 보호 원칙을 익힙니다.',
              unitId: 'senior-integrated'
            }
          ]
        }
      ]
    },
    {
      year: 3,
      stageId: 'y3-1',
      label: '3학년',
      sub: '연건 · 전공 심화 · 임상실습 시작',
      badge: '내 노트 학습',
      status: 'active',
      semesters: [
        {
          id: '3-1',
          label: '3-1',
          stageId: 'y3-1',
          courses: [
            {
              id: 'adult1',
              name: '성인건강간호학1 · 실습1',
              availability: 'study',
              prereqs: ['anatomy-1', 'anatomy-2', 'patho-1', 'patho-2', 'pharm', 'fund-nursing', 'fund-prac', 'informatics'],
              leadsTo: ['adult2', 'integrated'],
              guide: '계통별 성인 질환의 병태·사정·치료·간호중재를 통합하는 핵심 전공입니다. 내가 정리한 질환별 `.md` 파일을 올려 감별 비교표와 플래시카드로 학습해 보세요.',
              unitId: 'clinical-major',
              action: { type: 'unit', unitId: 'clinical-major', label: '내 3학년 전공 노트 열기 →' }
            },
            {
              id: 'child',
              name: '아동건강간호학',
              availability: 'study',
              prereqs: ['anatomy-1', 'anatomy-2', 'patho-1', 'patho-2', 'pharm', 'fund-nursing', 'comm'],
              leadsTo: ['child-prac', 'integrated'],
              guide: '성장발달 단계별 아동과 가족 중심 간호를 배웁니다. 질환·발달 정리본을 업로드해 단서 플래시카드로 복습할 수 있습니다.',
              unitId: 'clinical-major',
              action: { type: 'unit', unitId: 'clinical-major', label: '내 3학년 전공 노트 열기 →' }
            },
            {
              id: 'elder',
              name: '노인건강간호학 · 실습',
              availability: 'study',
              prereqs: ['anatomy-1', 'anatomy-2', 'patho-1', 'patho-2', 'pharm', 'fund-nursing', 'fund-prac', 'comm', 'health-edu'],
              leadsTo: ['integrated'],
              guide: '노화에 따른 신체·인지 변화와 노인 포괄 사정, 낙상·만성질환 안전 간호를 다룹니다.',
              unitId: 'clinical-major',
              action: { type: 'unit', unitId: 'clinical-major', label: '내 3학년 전공 노트 열기 →' }
            }
          ]
        },
        {
          id: '3-2',
          label: '3-2',
          stageId: 'y3-2',
          courses: [
            {
              id: 'adult2',
              name: '성인건강간호학2 · 실습2',
              availability: 'study',
              prereqs: ['adult1', 'anatomy-2', 'patho-1', 'patho-2', 'pharm', 'fund-nursing'],
              leadsTo: ['integrated'],
              guide: '성인1에 이어 심화 계통과 중증·응급 간호로 확장됩니다. 본인 정리본을 단원별로 추가해 누적 복습해 보세요.',
              unitId: 'clinical-major'
            },
            {
              id: 'women',
              name: '여성건강간호학',
              availability: 'study',
              prereqs: ['anatomy-2', 'fund-nursing', 'comm', 'health-edu'],
              leadsTo: ['women-mgmt-prac'],
              guide: '생애주기 여성 건강과 임신·분만·산욕 간호를 다룹니다.',
              unitId: 'clinical-major'
            },
            {
              id: 'child-prac',
              name: '아동건강간호학실습',
              prereqs: ['child', 'fund-prac', 'comm'],
              leadsTo: ['integrated'],
              guide: '아동건강간호학 이론을 임상 현장에 적용하는 실습 과정입니다.',
              unitId: 'clinical-major'
            },
            {
              id: 'mgmt',
              name: '간호관리학',
              availability: 'study',
              prereqs: ['informatics', 'comm'],
              leadsTo: ['women-mgmt-prac', 'integrated'],
              guide: '간호전달체계, 환자안전, 질 향상과 리더십을 다룹니다.',
              unitId: 'clinical-major'
            }
          ]
        }
      ]
    },
    {
      year: 4,
      stageId: 'y4',
      label: '4학년',
      sub: '연건 · 통합 임상 · 전문직 완성',
      badge: '통합 정리',
      status: 'active',
      semesters: [
        {
          id: '4-1',
          label: '4-1',
          stageId: 'y4',
          courses: [
            {
              id: 'psych',
              name: '정신건강간호학 · 실습',
              availability: 'study',
              prereqs: ['comm', 'pharm'],
              leadsTo: ['integrated'],
              guide: '치료적 의사소통과 정신건강 간호 중재를 임상과 연계해 익힙니다.',
              unitId: 'senior-integrated'
            },
            {
              id: 'community',
              name: '지역사회간호학 · 실습',
              availability: 'study',
              prereqs: ['human-health', 'health-edu', 'comm', 'informatics'],
              leadsTo: ['integrated'],
              guide: '지역사회 건강사정, 역학, 건강증진 및 방문·일차보건의료 간호를 다룹니다.',
              unitId: 'senior-integrated'
            },
            {
              id: 'women-mgmt-prac',
              name: '여성 · 간호관리 실습',
              prereqs: ['women', 'mgmt', 'fund-prac'],
              leadsTo: ['integrated'],
              guide: '여성건강간호학과 간호관리학 이론을 현장에서 통합 적용하는 실습입니다.'
            },
            {
              id: 'research',
              name: '간호연구개론',
              prereqs: ['intro-nursing', 'nursing-stat', 'informatics'],
              leadsTo: ['integrated'],
              guide: '간호통계학과 간호정보학을 바탕으로 근거기반실무(EBP)와 연구 설계를 익힙니다.'
            }
          ]
        },
        {
          id: '4-2',
          label: '4-2',
          stageId: 'y4',
          courses: [
            {
              id: 'ethics',
              name: '간호윤리',
              prereqs: ['intro-nursing'],
              leadsTo: ['integrated'],
              guide: '임상 현장의 윤리적 의사결정과 환자 권리·전문직 책무를 다집니다.'
            },
            {
              id: 'integrated',
              name: '통합간호실습',
              availability: 'study',
              prereqs: ['adult1', 'adult2', 'fund-nursing', 'fund-prac', 'informatics'],
              leadsTo: [],
              guide: '전 학년 전공 지식과 임상술기를 종합 적용하는 마무리 실습입니다. 누적한 내 정리본과 오답노트로 최종 점검해 보세요.',
              unitId: 'senior-integrated',
              action: { type: 'unit', unitId: 'senior-integrated', label: '내 4학년 통합 노트 열기 →' }
            }
          ]
        }
      ]
    }
  ];

  window.ShineBridgeData = { units, compareTables, upcomingUnits, roadmapStages, roadmapYears };
})();
