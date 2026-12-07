# PLAYROOM — Cloudflare 실시간 이벤트 게임 플랫폼 (MVP)

6자리 방 번호로 참가하고, 사회자가 게임 진행을 통제하는 실시간 이벤트 웹앱의 첫 번째 실행 버전입니다.

## 현재 구현된 기능
- 사회자: 행사 생성 및 6자리 방 번호 발급
- 참가자: 방 번호와 이름으로 입장 (최대 50명)
- 실시간 참가자 목록 및 연결 상태
- 사회자 주도 문제 시작 / 정답 공개 / 다음 문제 / 일시정지 / 재개 / 초기화
- 참가자 객관식 답변 제출
- 정답 공개 및 정답자 점수 집계 (문제당 100점)
- 서버 기준 종료 시각을 이용한 타이머
- Durable Object에 게임 상태 저장, 재접속 시 최신 상태 수신

## 사전 준비
- Node.js 20 이상 권장
- Cloudflare 계정
- npm

## 로컬 프론트엔드 미리보기
```bash
npm install
npm run dev
```

Vite 미리보기만으로는 Cloudflare Worker API가 실행되지 않으므로 실제 방 생성/동기화는 아래 로컬 Cloudflare 개발환경으로 실행하세요.

## Cloudflare 리소스 생성
```bash
npx wrangler login
npx wrangler d1 create playroom-db
```
D1 생성 명령이 출력한 `database_id`를 `wrangler.toml`의 `database_id`에 입력합니다.

```bash
npx wrangler d1 execute playroom-db --local --file=./schema.sql
npx wrangler d1 execute playroom-db --remote --file=./schema.sql
```

## 로컬에서 Worker + 프론트엔드 함께 실행
```bash
npm install
npm run build
npx wrangler dev
```
브라우저에서 Wrangler가 출력한 localhost 주소로 접속합니다. 두 개 이상의 시크릿/시크릿 창 또는 휴대폰에서 같은 주소로 접속해 동작을 확인할 수 있습니다.

## 배포
```bash
npm run deploy
```

배포 후 `https://<worker-name>.<account-subdomain>.workers.dev` 주소가 생성됩니다.

## 중요한 운영 전 보완 사항
이 버전은 작동 가능한 MVP/프로토타입입니다. 공개 서비스로 운영하기 전에 다음을 추가해야 합니다.
1. 사회자 계정 인증 및 행사 소유권 관리
2. 참가자 토큰의 안전한 저장/회전, 재접속 세션 복구
3. 방 만료 및 정리 작업 (Cron Trigger)
4. 답변 중복/시간 경계 조건과 점수 정책 테스트
5. 게임 템플릿 편집기와 행사별 게임 구성 저장
6. 요청 제한, 남용 방지, 개인정보 보관 정책
7. 웹소켓 재연결 backoff 및 운영 모니터링

## 구조
- `src/`: React 참가자/사회자 화면
- `worker/index.ts`: Workers API 및 방별 Durable Object
- `schema.sql`: D1 스키마
- `wrangler.toml`: Cloudflare 배포 설정

방 번호는 입장 식별자이며 관리자 인증 수단이 아닙니다. 호스트 토큰은 외부에 공유하지 마세요.
