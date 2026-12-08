# 스킬 출처

Claude Code 는 이 폴더(`.claude/skills/`)의 스킬만 자동으로 읽습니다.
`.agents/skills/` 에 있는 스킬은 이 폴더에 심볼릭 링크로 연결해 두었습니다(다른 에이전트도 같은 파일을 씁니다).

| 스킬                             | 위치                           | 출처                                                                                           | 받은 시점  |
| -------------------------------- | ------------------------------ | ---------------------------------------------------------------------------------------------- | ---------- |
| agent-browser                    | `.claude/skills/`              | vercel-labs/agent-browser (`skills-lock.json`)                                                 | 2026-07-30 |
| next-cache-components-adoption   | `.claude/skills/`              | vercel/next.js (`skills-lock.json`)                                                            | 2026-07-30 |
| workers-best-practices           | `.claude/skills/`              | cloudflare/skills `skills/workers-best-practices` @47dfc2c                                     | 2026-12-08 |
| wrangler                         | `.claude/skills/`              | cloudflare/skills `skills/wrangler` @47dfc2c                                                   | 2026-12-08 |
| web-perf                         | `.claude/skills/`              | cloudflare/skills `skills/web-perf` @47dfc2c                                                   | 2026-12-08 |
| supabase-postgres-best-practices | `.claude/skills/`              | supabase/agent-skills `skills/supabase-postgres-best-practices` @c9be0e9                       | 2026-12-08 |
| vercel-react-best-practices      | `.agents/skills/` (링크)       | vercel-labs/agent-skills `skills/react-best-practices` — 2026-12-08 @5a37a63 과 규칙 동일 확인 | 2026-06-27 |
| vercel-composition-patterns      | `.agents/skills/` (링크)       | vercel-labs/agent-skills `skills/composition-patterns` — 2026-12-08 @5a37a63 과 규칙 동일 확인 | 2026-06-27 |
| web-design-guidelines            | `.agents/skills/` (링크)       | vercel-labs/agent-skills `skills/web-design-guidelines` 1.1.0 @5a37a63 (규칙 파일 동봉)        | 2026-12-08 |
| building-components              | `.agents/skills/` (링크)       | —                                                                                              | 2026-06-27 |
| next-cache-components-optimizer  | `.agents/skills/` (링크)       | —                                                                                              | 2026-06-27 |
| hallmark                         | `.agents/skills/` (링크 안 함) | 새 랜딩·리디자인용 디자인 스킬이라 평소 작업에는 연결하지 않음                                 | 2026-05-26 |

## 넣지 않은 것

- `vercel-optimize`: Vercel 비용 감사용. 지금은 Cloudflare 에 배포하므로 맞지 않습니다.
- cloudflare/skills 의 `nextjs-on-cloudflare`: 새 프로젝트에 vinext 를 권합니다. 이 프로젝트는 OpenNext 를 쓰므로 넣지 않았습니다.

## 업데이트 방법

각 저장소를 받아 같은 이름의 폴더를 통째로 바꾸고, 위 표의 커밋과 날짜를 고칩니다.
