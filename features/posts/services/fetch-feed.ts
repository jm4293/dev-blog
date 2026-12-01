import { createSupabaseStaticClient } from '@/supabase/static.supabase';
import type { RssPost } from '@/utils/rss';

interface FetchFeedPostsParams {
  /** 이 태그가 붙은 글만 */
  tag?: string;
  /** 이 회사의 글만 */
  companyId?: string;
  limit?: number;
}

type FeedRow = {
  title: string;
  summary: string | null;
  url: string;
  author: string | null;
  published_at: string;
  company: { name: string } | { name: string }[] | null;
};

/** RSS 피드용 최신 글 조회 (공개 데이터 — 쿠키를 읽지 않는 정적 클라이언트) */
export async function fetchFeedPosts({ tag, companyId, limit = 50 }: FetchFeedPostsParams = {}): Promise<RssPost[]> {
  const supabase = createSupabaseStaticClient();

  let query = supabase
    .from('posts')
    .select('title, summary, url, author, published_at, company:companies(name)')
    .order('published_at', { ascending: false })
    .limit(limit);

  if (tag) {
    query = query.contains('tags', [tag]);
  }
  if (companyId) {
    query = query.eq('company_id', companyId);
  }

  const { data, error } = await query;

  if (error) {
    throw error;
  }

  return ((data as FeedRow[]) || []).map((post) => {
    // 조인 결과가 배열로 올 수 있으므로 첫 항목만 사용
    const company = Array.isArray(post.company) ? post.company[0] : post.company;
    return {
      title: post.title,
      summary: post.summary,
      url: post.url,
      author: post.author,
      published_at: post.published_at,
      companyName: company?.name,
    };
  });
}
