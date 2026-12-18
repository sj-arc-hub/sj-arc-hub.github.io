import {trackOptions} from './track-labels.js';
import {progress} from './member-tracks.js';

const guide={
  '운영':[
    {
      title:'기체 조립과 기본 조종',
      skill:'모터와 비행 제어기 등 주요 부품의 역할을 익혀요. 기체를 조립하고 펌웨어를 설치한 뒤 기본 조종을 연습해요.',
      example:'직접 조립한 기체 사진에 부품 이름을 표시하고, 처음에 헷갈렸던 점을 적은 실습 노트'
    },
    {
      title:'비행 계획과 결과 분석',
      skill:'지상관제 프로그램에서 경유점을 정하고, 비행 기록을 보며 계획한 경로와 실제로 지나간 경로를 비교해요.',
      example:'모의 비행에서 두 경로가 어긋난 구간을 표시하고, 설정을 바꾸기 전후의 차이를 정리한 발표 자료'
    },
    {
      title:'목적에 맞는 기체 구성',
      skill:'촬영이나 관측 목적에 맞게 기체와 카메라, 센서를 조합해요. 원하는 결과가 나왔는지 확인하고 개선할 점을 찾아요.',
      example:'풍경 촬영용 기체의 구성과 카메라 장착 방식을 바꾸기 전후의 화면 흔들림을 비교한 영상'
    }
  ],
  '개발':[
    {
      title:'개발 환경 준비',
      skill:'Ubuntu에서 PX4와 Gazebo로 모의 비행을 실행하고, ROS 2에서 가상 기체의 상태를 확인해요.',
      example:'가상 기체가 뜬 화면과 상태 값이 표시된 화면을 캡처하고, 설치 중 막힌 부분을 어떻게 해결했는지 적은 메모'
    },
    {
      title:'센서 데이터를 다루는 코드 작성',
      skill:'센서 데이터를 읽고 처리하는 ROS 2 노드를 직접 만들어요. 시뮬레이션에서 코드가 예상대로 동작하는지 확인해요.',
      example:'기체 위치를 읽어 경로에서 벗어난 거리를 계산하는 코드와 예상값, 실제 출력값을 함께 보여 주는 시연 영상'
    },
    {
      title:'실제 장비에서 기능 검증',
      skill:'직접 만든 기능을 기체에 연결한 소형 컴퓨터(SBC)에서 실행해요. 시뮬레이션과 실제 장비에서 나온 결과를 비교해요.',
      example:'같은 기능을 두 환경에서 실행한 기록을 나란히 놓고, 실제 장비에서 데이터가 늦게 도착한 이유를 분석한 문서'
    },
    {
      title:'비행 제어 소프트웨어 확장',
      skill:'비행 제어기 내부의 동작을 이해하고 PX4 모듈을 만들거나 수정해요. 변경한 부분이 기존 기능에 미친 영향도 확인해요.',
      example:'기체 상태를 기록하는 모듈의 변경 내용과 센서 값이 정상일 때, 누락됐을 때의 테스트 결과를 담은 보고서'
    }
  ]
};

export function levelGuide(levels,member){
  const current=member?.active?progress(member):[];
  return `<section class="level-guide" id="guide" aria-labelledby="guide-title">
    <div class="guide-head"><h2 id="guide-title">단계별 역량과 승급자료</h2>
      <button type="button" id="guide-toggle" aria-controls="guide-tracks">모두 펼치기</button>
    </div>
    <p>궁금한 단계를 눌러 보세요. LV1은 가입과 함께 시작해요. LV2부터는 직접 해 본 활동을 잘 보여 주는 자료로 승급을 신청해 주세요.</p>
    <div class="tracks" id="guide-tracks">${trackOptions.map(([track,label])=>{
      const stages=levels[track];
      const mine=current.find(r=>r.track===track)?.level;
      const openAt=Math.min((mine||1)+1,stages.length);
      return `<section aria-label="${label} 트랙"><h3>${label} 트랙 <span>${stages.length}단계</span></h3>
        ${stages.map((name,i)=>{
          const {title,skill,example}=guide[track][i];
          const n=i+1;
          return `<details ${n===openAt?'open':''}>
            <summary><span class="stage-no">LV${n}</span>
              <span class="stage-title">${title}<small>${name}${mine===n?' · 내 레벨':''}</small></span>
            </summary>
            <div class="stage-info"><p>${skill}</p>
              <p class="stage-example"><strong>${n===1?'첫 실습 기록 예시 · 제출 불필요':'승급자료 예시'}</strong>${example}</p>
            </div>
          </details>`;
        }).join('')}
      </section>`;
    }).join('')}</div>
    <p class="guide-tip">팀으로 실습했다면 내가 맡은 부분과 결과를 함께 적어 주세요. 위 예시는 참고용이에요.</p>
  </section>`;
}

export function enableGuide(root){
  const toggle=root.querySelector('#guide-toggle');
  const rows=[...root.querySelectorAll('.tracks details')];
  const allOpen=()=>rows.every(row=>row.open);
  const refresh=()=>{toggle.textContent=allOpen()?'모두 접기':'모두 펼치기';};
  for(const row of rows)row.addEventListener('toggle',refresh);
  toggle.addEventListener('click',()=>{
    const expand=!allOpen();
    for(const row of rows)row.open=expand;
    refresh();
  });
}
