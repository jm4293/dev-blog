/**
 * 수집 크론 Worker
 *
 * GitHub Actions의 schedule이 며칠씩 건너뛰는 일이 있어, Cloudflare 크론이 정해진 시각에
 * 수집 워크플로(fetch-posts.yml)를 workflow_dispatch로 깨운다.
 * 주소가 없는 Worker다(workers_dev: false) — 밖에서 호출해 수집을 일으킬 수 없다.
 */
const worker = {
  async scheduled(_controller, env) {
    if (!env.GITHUB_TOKEN) {
      throw new Error('GITHUB_TOKEN 시크릿이 없습니다 — npx wrangler secret put GITHUB_TOKEN');
    }

    const url = `https://api.github.com/repos/${env.GITHUB_REPO}/actions/workflows/${env.WORKFLOW_FILE}/dispatches`;
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.GITHUB_TOKEN}`,
        Accept: 'application/vnd.github+json',
        'X-GitHub-Api-Version': '2022-11-28',
        // GitHub API는 User-Agent가 없는 요청을 거부한다
        'User-Agent': 'dev-blog-fetch-cron',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ ref: env.WORKFLOW_REF }),
    });

    if (!response.ok) {
      // 던져야 Cloudflare 대시보드에 크론 실패로 남는다 (토큰 만료 등)
      const detail = (await response.text()).slice(0, 300);
      throw new Error(`워크플로 실행 요청 실패: ${response.status} ${detail}`);
    }
  },
};

export default worker;
