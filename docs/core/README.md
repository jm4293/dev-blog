# 프로젝트 문서 가이드

이 디렉토리는 devBlog.kr 프로젝트의 주요 문서들을 포함합니다.

## 📁 문서 구조

### 핵심 문서 (`docs/core/`)

- **[project-overview.md](./project-overview.md)** - 프로젝트 전체 개요
- **[features.md](./features.md)** - 핵심 기능 명세
- **[folder-structure.md](./folder-structure.md)** - 폴더 구조 및 파일 배치 규칙
- **[coding-conventions.md](./coding-conventions.md)** - 코딩 컨벤션
- **[agent-guidelines.md](./agent-guidelines.md)** - AI Agent가 프로젝트 작업 시 참고할 가이드라인

### 기술 문서 (`docs/technical/`)

- **[techstack.md](../technical/techstack.md)** - 사용 기술 스택 상세 설명
- **[database-schema.md](../technical/database-schema.md)** - 데이터베이스 스키마
- **[api-specification.md](../technical/api-specification.md)** - API 엔드포인트
- **[environment-setup.md](../technical/environment-setup.md)** - 환경 변수 설정
- **[cloudflare-deploy.md](../technical/cloudflare-deploy.md)** - Cloudflare Workers 배포
- **[isr-setup-guide.md](../technical/isr-setup-guide.md)** - ISR 캐시 갱신
- **[push-notifications.md](../technical/push-notifications.md)** - Web Push 알림 구현 가이드
- **[analytics-events.md](../technical/analytics-events.md)** - GA4 이벤트 목록

### 마케팅 & SEO (`docs/marketing/`)

- **[seo-strategy.md](../marketing/seo-strategy.md)** - SEO 전략 및 실행 계획
- **[community-intro.md](../marketing/community-intro.md)** - 커뮤니티 소개용 문서
- **[promotion-templates.md](../marketing/promotion-templates.md)** - 홍보 템플릿 모음

### 기술 이슈 & 해결 (`docs/troubleshooting/`)

- **[google-search-console-redirect-error.md](../troubleshooting/google-search-console-redirect-error.md)** - GSC 리다이렉트 오류 해결

## 🔄 문서 업데이트 가이드

1. **코드 변경 시**: 관련 문서를 함께 업데이트
2. **새 기능 추가 시**: `features.md`에 명세 추가
3. **DB 스키마 변경 시**: `docs/technical/database-schema.md` 업데이트
4. **폴더 구조 변경 시**: `folder-structure.md` 업데이트

## 📝 문서 작성 원칙

- **간결하고 명확하게**: 불필요한 설명은 제거
- **최신 상태 유지**: 코드와 문서를 항상 동기화
- **예제 포함**: 가능한 한 코드 예제 포함
- **Agent 친화적**: AI Agent가 이해하기 쉬운 구조와 표현
