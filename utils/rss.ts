/** RSS 2.0 피드 생성 (전체 피드와 태그별·회사별 피드가 공유) */

export interface RssPost {
  title: string;
  summary?: string | null;
  url: string;
  author?: string | null;
  published_at: string;
  companyName?: string;
}

interface BuildRssFeedInput {
  /** 채널 제목 (예: 'devBlog.kr - Backend') */
  title: string;
  description: string;
  /** 이 피드가 대표하는 페이지 URL */
  link: string;
  /** 피드 자신의 URL (atom:link rel="self") */
  selfUrl: string;
  /** 사이트 기준 URL (로고 등) */
  baseUrl: string;
  posts: RssPost[];
}

export function escapeXml(text: string): string {
  if (!text) return '';
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

/**
 * CDATA 섹션용 원문 처리
 * CDATA 안에서는 XML 이스케이프가 불필요하며(이중 이스케이프되어 리더에 &amp;로 표시됨),
 * 종료 시퀀스 `]]>`만 CDATA를 분할해 무력화한다.
 */
function cdata(text: string): string {
  if (!text) return '';
  return text.split(']]>').join(']]]]><![CDATA[>');
}

export function buildRssFeed({ title, description, link, selfUrl, baseUrl, posts }: BuildRssFeedInput): string {
  const lastBuildDate = new Date().toUTCString();
  const lastPostDate = posts.length > 0 ? new Date(posts[0].published_at).toUTCString() : lastBuildDate;

  const itemsXml = posts
    .map((post) => {
      const companyName = post.companyName || 'Unknown';

      return `    <item>
      <title><![CDATA[${cdata(post.title)}]]></title>
      <link>${escapeXml(post.url)}</link>
      <description><![CDATA[${cdata(post.summary || '')}]]></description>
      <author>${escapeXml(post.author || companyName)}</author>
      <category><![CDATA[${cdata(companyName)}]]></category>
      <pubDate>${new Date(post.published_at).toUTCString()}</pubDate>
      <guid isPermaLink="true">${escapeXml(post.url)}</guid>
    </item>`;
    })
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title><![CDATA[${cdata(title)}]]></title>
    <link>${escapeXml(link)}</link>
    <atom:link href="${escapeXml(selfUrl)}" rel="self" type="application/rss+xml" />
    <description><![CDATA[${cdata(description)}]]></description>
    <language>ko-kr</language>
    <copyright>© 2024-${new Date().getFullYear()} devBlog.kr</copyright>
    <lastBuildDate>${lastBuildDate}</lastBuildDate>
    <pubDate>${lastPostDate}</pubDate>
    <image>
      <url>${baseUrl}/logo.png</url>
      <title>devBlog.kr</title>
      <link>${baseUrl}</link>
    </image>
${itemsXml}
  </channel>
</rss>`;
}

export const RSS_HEADERS = {
  'Content-Type': 'application/rss+xml; charset=utf-8',
  'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400',
};
