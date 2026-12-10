import { cache } from 'react';
import { findBySlug, slugify } from '@/utils';
import { createSupabaseStaticClient } from '@/supabase/static.supabase';
import type { Company, Tag } from '@/supabase/types.supabase';

/**
 * 태그/회사 전체 목록 조회 (랜딩 페이지, sitemap, generateStaticParams용)
 * 쿠키가 필요 없는 공개 데이터이므로 정적 클라이언트를 사용한다.
 * generateMetadata와 페이지 본문이 같은 요청 안에서 중복 호출하므로 React.cache로 요청 단위 dedupe.
 */

export const fetchAllTags = cache(async (): Promise<Tag[]> => {
  const supabase = createSupabaseStaticClient();

  const { data, error } = await supabase
    .from('tags')
    .select('id, name, category, usage_count, is_featured, created_at, updated_at')
    .order('usage_count', { ascending: false });

  if (error) {
    throw error;
  }

  return (data as Tag[]) || [];
});

export type CompanySummary = Pick<Company, 'id' | 'name' | 'name_en' | 'logo_url' | 'blog_url' | 'description'>;

export const fetchActiveCompanies = cache(async (): Promise<CompanySummary[]> => {
  const supabase = createSupabaseStaticClient();

  const { data, error } = await supabase
    .from('companies')
    .select('id, name, name_en, logo_url, blog_url, description')
    .eq('is_active', true)
    .order('name', { ascending: true });

  if (error) {
    throw error;
  }

  return (data as CompanySummary[]) || [];
});

/** 회사 슬러그 (영문명 우선) */
export function companySlug(company: { name: string; name_en?: string }): string {
  return slugify(company.name_en || company.name);
}

/** 슬러그로 태그 조회 (없으면 undefined) */
export async function findTagBySlug(slug: string): Promise<Tag | undefined> {
  const tags = await fetchAllTags();
  return findBySlug(tags, slug, (tag) => tag.name);
}

/** 수집을 끈 회사까지 포함한 전체 목록 — 슬러그로 회사 랜딩을 찾을 때만 쓴다 */
const fetchAllCompanies = cache(async (): Promise<CompanySummary[]> => {
  const supabase = createSupabaseStaticClient();

  const { data, error } = await supabase
    .from('companies')
    .select('id, name, name_en, logo_url, blog_url, description')
    .order('name', { ascending: true });

  if (error) {
    throw error;
  }

  return (data as CompanySummary[]) || [];
});

/**
 * 슬러그로 회사 조회 (없으면 undefined)
 * - 수집을 끈(is_active=false) 회사도 찾는다. 그 회사의 예전 글은 글 목록에 계속 나오고
 *   카드의 회사 링크가 /companies/[slug]로 이어지므로, 활성 회사만 찾으면 그 링크가 404가 된다.
 * - 회사 목록(/companies)·sitemap·generateStaticParams는 fetchActiveCompanies를 써서 활성 회사만 싣는다.
 */
export async function findCompanyBySlug(slug: string): Promise<CompanySummary | undefined> {
  const companies = await fetchAllCompanies();
  return findBySlug(companies, slug, companySlug);
}

export interface SitemapLastModified {
  /** 가장 최근에 수집된 글의 시각 (목록 페이지용) */
  latest?: Date;
  /** 회사 id → 그 회사의 최신 글 수집 시각 */
  byCompanyId: Map<string, Date>;
  /** 태그 이름 → 그 태그가 붙은 최신 글 수집 시각 */
  byTag: Map<string, Date>;
}

// 최근 글만 훑어도 활발한 회사·태그의 최신 시각은 모두 잡힌다. 이 범위 밖(오래 글이 없는) 항목은 lastmod를 비운다.
const SITEMAP_RECENT_POSTS = 1000;

/**
 * sitemap의 lastmod 계산용 — 페이지 내용이 실제로 바뀐 시각(= 그 목록에 새 글이 수집된 시각)
 *
 * lastmod를 sitemap 생성 시각으로 채우면 검색엔진이 값을 신뢰하지 않게 되므로,
 * 글이 DB에 들어온 시각(created_at)을 기준으로 회사·태그별 최신 시각을 구한다.
 */
export async function fetchSitemapLastModified(): Promise<SitemapLastModified> {
  const supabase = createSupabaseStaticClient();

  const { data, error } = await supabase
    .from('posts')
    .select('company_id, tags, created_at')
    .order('created_at', { ascending: false })
    .limit(SITEMAP_RECENT_POSTS);

  if (error) {
    throw error;
  }

  const result: SitemapLastModified = { byCompanyId: new Map(), byTag: new Map() };

  // created_at 내림차순이므로 처음 만난 값이 곧 최신
  for (const post of (data as { company_id: string; tags: string[] | null; created_at: string }[]) || []) {
    const date = new Date(post.created_at);
    if (Number.isNaN(date.getTime())) continue;

    result.latest ??= date;
    if (!result.byCompanyId.has(post.company_id)) {
      result.byCompanyId.set(post.company_id, date);
    }
    for (const tag of post.tags || []) {
      if (!result.byTag.has(tag)) {
        result.byTag.set(tag, date);
      }
    }
  }

  return result;
}
