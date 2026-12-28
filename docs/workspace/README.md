# Personal Workspace v0.1

`/workspace/`는 기존 GitHub Pages에 추가한 정적 개인 프로젝트 관리 앱이다. 별도 호스팅·유료 API·프레임워크 빌드가 필요하지 않다. 기존 Jekyll 레이아웃 및 콘텐츠는 유지한다.

## 기능
- 프로젝트 생성, 목표 수정, 단계별 완료 기준 및 검증 근거, 의사결정 기록
- 모바일 하단 홈·프로젝트·지식·더보기 메뉴와 처음 사용자 안내. 프로젝트 생성 후 현재 단계로 이동하여 질문, 완료 기준, 초안 저장, 완료 후 다음 단계 진행을 제공한다. 기존 데이터와 방법론 버전은 유지된다.
- 완료 프로젝트에서 회고와 포트폴리오 초안으로 이동하며, 새 방법론은 단계별 입력 폼으로 작성한다.
- 신규 방법론 버전 발행 (기존 프로젝트의 방법론 스냅샷 보존)
- 템플릿, 지식, 프롬프트, 회고 및 개선 계획
- 검토 전후를 구분하는 포트폴리오 초안, Markdown 다운로드
- 전체 JSON 백업 내보내기 (현재 UI 복원 미지원)

## 무료 로컬 모드
설정 없이 시작할 수 있고 현재 브라우저의 localStorage에만 저장한다. **인증/암호화/동기화를 제공하지 않으므로 회사 내부 자료나 개인정보 입력 금지.** 브라우저 삭제 또는 초기화로 데이터가 사라질 수 있다. 테스트용 데이터를 사용한다. 다른 브라우저 또는 PC에는 자동으로 이전되지 않는다.

## 갤럭시 PWA 설치
갤럭시 Chrome 또는 삼성 인터넷에서 `https://seongsik082.github.io/workspace/`로 접속하고 메뉴의 앱 설치 또는 홈 화면에 추가를 선택한다. Workspace 상단 앱 설치 버튼은 브라우저가 지원하는 경우 네이티브 설치 안내를 열고, 지원하지 않는 경우 메뉴 안내를 표시한다. manifest의 standalone 모드와 전용 192/512 아이콘을 사용하며 서비스 워커는 공개 앱 파일만 캐시한다. 로컬 모드는 앱 파일 캐시 이후 오프라인에서도 사용할 수 있으나, 클라우드 저장은 네트워크가 필요하다. 실제 갤럭시 기기에서의 설치 확인은 별도 필요하다.

## 무료 클라우드 모드 설정: 인증 앱 OTP 전용
1. Supabase Free 프로젝트를 생성한다. 유료 플랜이나 결제 수단 등록이 필요하다면 중단한다. `otp-schema.sql`을 SQL Editor에서 실행한다. 기존 `schema.sql`은 이전 이메일/비밀번호 방식의 참고용이며 신규 설치에 필요하지 않다.
2. 개인 기기에서 신뢰할 수 있는 CSPRNG로 20바이트 이상의 무작위 비밀 키를 Base32 형식으로 생성한다. Google Authenticator의 설정 키 입력 메뉴에서 계정 이름 Workspace, 시간 기반(TOTP), 6자리, 30초를 설정한다. **키를 GitHub·채팅·URL·브라우저 설정 파일에 올리지 않는다.** 키는 안전한 비밀번호 관리자에 복구용으로 보관한다.
3. Supabase Edge Function 비밀 환경 변수 `WORKSPACE_TOTP_SECRET`에 동일한 키를 등록한다. `edge/index.ts`, `edge/totp.mjs`를 같은 함수 폴더에 복사하여 `workspace-otp`라는 이름으로 배포한다. 이 전용 함수는 사용자 JWT 대신 자체 OTP/세션을 검증하므로 해당 함수만 `verify_jwt=false`로 설정한다. 서비스 역할 키는 Edge Function의 제공된 비밀 환경 변수만 사용한다.
4. `workspace/config.mjs`의 `otpEndpoint`를 `https://<project-ref>.supabase.co/functions/v1/workspace-otp`로 설정한다. 공개 URL만 커밋한다. 사용자 입력은 인증 앱의 6자리 코드 하나뿐이다.
5. 실제 함수 배포 후 올바른 코드, 잘못된 코드, 재사용, 비인증 저장 거절, 저장/로그아웃/다른 기기 조회를 검증한다. 독립 보안 검토 전 실제 회사 자료는 저장하지 않는다.

보호 설계: 5분당 최대 5번, 성공 전 누적 10번 시도 시 전역 잠금, 같은 OTP 시간 단계 재사용 방지, DB 직접 접근 차단, 해시로 저장하는 256비트 세션 토큰(최대 8시간), 수정 충돌 방지. 단일 사용자용이라 외부의 고의적 인증 시도로 잠금이 발생할 수 있다. 정상 사용자가 잠겼다면 키 노출 여부를 먼저 확인하고 SQL Editor에서 `update public.workspace_otp_guard set attempts=0,total_attempts=0,window_start=now() where id=1;`를 실행한다. 인증 앱 분실/유출 시 새 키를 등록하고 `delete from public.workspace_otp_sessions;`로 기존 세션을 취소하며 `last_counter`를 -1로 초기화한다. OTP 키는 저장소에 넣지 않는다.

무료 플랜은 용량 및 활동 제한이 있고 미사용 시 일시 정지될 수 있다. 로컬 데이터는 자동 이전되지 않는다. 공개 사이트의 소스는 항상 공개되며 인증은 **데이터**를 보호한다. 현재 Edge Function 및 실제 DB는 아직 배포·검증되지 않았다. 페이지 새로고침 또는 앱 재실행 시 다시 OTP 인증이 필요하다.

## 운영/개발
```sh
node --test tests/workspace-model.test.mjs tests/workspace-totp.test.mjs tests/workspace-views.test.mjs
node --check workspace/app.mjs
node --check workspace/storage.mjs
bundle exec jekyll serve --baseurl=""
```

공개 발행은 초기에는 검토한 Markdown을 수동으로 변환하여 기존 포트폴리오 데이터 또는 게시글에 반영한다. 자동 PR 발행, AI 모델 API, Jira 연동, 파일 업로드, 백업 가져오기, 계정 설정, 장기 감사 기록은 후속 범위로 남긴다. 이 기능 어느 것도 유료 서비스를 전제로 하지 않는다.
## Workspace v6: local data, conflict-safe transfer and future cloud setup

Schema remains 1 for compatibility with existing local data and workspace_otp_state JSONB. Projects may additionally contain scans[] (v1/v2/v3 normalized allowlisted metadata) and improvements[] (id, title, description, priority, status, evidence, source, createdAt). Improvement completion requires a non-empty verification record. No table migration is needed for these optional nested fields. Existing OTP session/guard tables and the revision check remain required.

Before enabling the OTP endpoint, export a complete local backup in each browser and keep it private. Then use More > Create cloud transfer file and select only authorized personal projects. The transfer omits PC scan histories and common assets; selected projects' descriptions, stage evidence, improvement records, methodology versions, reviews and publications remain, so inspect the JSON before sending. No data is uploaded by export. After home setup, authenticate and use More > Import reviewed cloud transfer file. The browser rejects standard full backups and scan history in cloud transfer files, and blocks other collisions rather than replacing existing records. Existing state save uses revision-based conditional updates; a conflicting save fails instead of overwriting another device. A prior full local backup remains available for local-only merge; transfer is not a general-purpose sanitizer or automatic migration.

Home integration checklist: confirm repository and device scopes; create dedicated Supabase project and run otp-schema.sql; set private Edge Function secrets and deploy using the documented origin and OTP function; verify OTP replay prevention, lockout/recovery, expired sessions, direct table denial, size limit, and conflicting writes; then configure the public endpoint only. Test a synthetic personal transfer first, confirm no work data or scan IDs entered cloud storage, and verify browser backup/export and Galaxy PWA behavior. No production cloud credentials or infrastructure are provisioned by this change. Do not put OTP seeds, service-role credentials, Git credentials or local report files in the public repo.
