# Opening cinematic review — 2026-12-14

Scope: 20 sequential source-review/improvement passes. Each pass reran ten invariant checks spanning cinematography, framing, graphics, natural motion, stability and effects. These are code/numerical checks, not rendered-film visual inspections or mobile GPU benchmarks. Existing soundtrack, scene timings, face sequence, six-row audience zoom, and isolated background remain in scope for regression testing.

| Pass | Focus | Improvement | Repeated checks |
|---:|---|---|---:|
| 1 | 구도·그래픽 | 객석 앞뒤 밝기와 원근감 균형 | 10/10 |
| 2 | 자연스러움 | 환호할 때 관객의 몸 움직임이 화면 크기에 비례하도록 조정 | 10/10 |
| 3 | 영상미·그래픽 | 무대 바닥과 금빛 테두리의 깊이·명암 강화 | 10/10 |
| 4 | 안정성 | 문과 입장 조명이 사라진 후 불필요한 SVG 갱신 차단 | 10/10 |
| 5 | 구도·영상미 | 오브젝트 회전 장면에서 카메라 기울기 완화 | 10/10 |
| 6 | 자연스러움 | 힘주는 몸의 고주파 진동을 낮추되 힘 표현 유지 | 10/10 |
| 7 | 자연스러움 | 머리와 상체의 진동이 과도하게 겹치는 현상 완화 | 10/10 |
| 8 | 그래픽·자연스러움 | 게임 패널 등장 시 과한 튕김을 줄이고 정착을 부드럽게 | 10/10 |
| 9 | 자연스러움·구도 | 패널이 나타나기 전 불필요한 위치 튕김 제거 | 10/10 |
| 10 | 그래픽·안정성 | 3D 물체가 나타날 때 가시성 임계값 완화 | 10/10 |
| 11 | 안정성 | 동일 시점 캐릭터 포즈를 양손 투영 계산에 재사용 | 10/10 |
| 12 | 안정성 | 고정된 소환 시작 손 위치를 화면 크기별 제한 캐시에 저장 | 10/10 |
| 13 | 안정성·그래픽 | 완전히 사라진 패널 및 물체를 페인트 대상에서 제외 | 10/10 |
| 14 | 안정성 | 광선에 겹치는 고비용 다중 그림자 필터 완화 | 10/10 |
| 15 | 이펙트·그래픽 | 빛꼬리의 폭을 화면 크기에 비례시키고 궤적의 불연속 완화 | 10/10 |
| 16 | 이펙트·자연스러움 | 입자가 화면 경계에서 순간적으로 재등장하지 않도록 페이드 | 10/10 |
| 17 | 이펙트 | 수렴 광선이 중심에 접근하면서 자연스럽게 사라지도록 조정 | 10/10 |
| 18 | 영상미·그래픽 | 배너 광선의 대비와 장식 가독성 개선 | 10/10 |
| 19 | 자연스러움·영상미 | 메인 배너의 확대 반동을 낮추고 안정적인 정착 | 10/10 |
| 20 | 안정성 | 동일 음악 시간의 반복 계산 차단 및 회귀 검증 추가 | 10/10 |

Initial checks: 10/10. Repeated invariant checks: 200/200. Each change also passed a source-level change guard. Browser suite and production deployment require independent confirmation.
