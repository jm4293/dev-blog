'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { slugify } from '@/utils';
import { Search } from 'lucide-react';
import { BlogLogoImage } from '@/components/image';
import type { CompanySummary } from '../services/fetch-taxonomy';

interface CompanyDirectoryProps {
  companies: CompanySummary[];
}

/**
 * 기업 목록 + 이름 검색
 *
 * 140여 개가 한 번에 나열되므로 이름으로 바로 찾을 수 있게 하고,
 * 모바일에서는 설명을 숨긴 2열 목록으로 스크롤 길이를 줄인다.
 * (서버에서 전체 목록이 그대로 렌더링되므로 검색엔진에는 모든 링크가 보인다)
 */
export function CompanyDirectory({ companies }: CompanyDirectoryProps) {
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const keyword = query.trim().toLowerCase();
    if (!keyword) return companies;

    return companies.filter((company) =>
      [company.name, company.name_en, company.description].some((field) => field?.toLowerCase().includes(keyword)),
    );
  }, [companies, query]);

  return (
    <>
      <div className="relative mb-6">
        <Search
          className="pointer-events-none absolute left-4 top-1/2 z-10 h-5 w-5 -translate-y-1/2 text-muted-foreground"
          aria-hidden
        />
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="기업 이름으로 찾기 (예: 토스, toss)"
          aria-label="기업 이름 검색"
          className="glass-card w-full rounded-xl py-3 pl-12 pr-4 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground/30"
        />
      </div>

      {filtered.length === 0 ? (
        <p role="status" className="py-12 text-center text-muted-foreground">
          &lsquo;{query.trim()}&rsquo;에 해당하는 기업이 없습니다.
        </p>
      ) : (
        <ul className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3 xl:grid-cols-4">
          {filtered.map((company) => (
            <li key={company.id}>
              <Link
                href={`/companies/${slugify(company.name_en || company.name)}`}
                prefetch={false}
                className="flex h-full items-center gap-3 rounded-xl border border-border bg-card p-3 transition-all hover:-translate-y-0.5 hover:shadow-md sm:p-4"
              >
                <BlogLogoImage logoUrl={company.logo_url} companyName={company.name} width={40} height={40} />
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-foreground sm:text-base">{company.name}</p>
                  {company.description && (
                    <p className="hidden truncate text-xs text-muted-foreground sm:block">{company.description}</p>
                  )}
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
