import { Suspense } from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, Calendar, Newspaper } from 'lucide-react';
import { NewsFiltersClient } from '@/components/public/NewsFiltersClient';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { SafeImage } from '@/components/ui/SafeImage';
import { CardGridSkeleton, Skeleton } from '@/components/ui/Skeleton';
import { getPublishedNews } from '@/lib/data/public';
import { formatDate, formatNewsCategoryLabel } from '@/lib/utils';

export const metadata: Metadata = {
  title: 'News & Announcements',
  description:
    'Official competitive rulings, tournament announcements, schedule updates, and platform releases on E-SPORT X.',
};

type SearchParamsInput = Promise<{
  category?: string;
  q?: string;
}>;

async function NewsContent({
  searchParams,
}: {
  searchParams: SearchParamsInput;
}) {
  const sp = await searchParams;
  const category = sp.category ?? 'all';
  const q = sp.q ?? '';

  const posts = await getPublishedNews({ category, q, limit: 30 });

  return (
    <div className="space-y-8">
      <NewsFiltersClient activeCategory={category} initialQuery={q} />

      {posts.length === 0 ? (
        <EmptyState
          icon={<Newspaper className="h-6 w-6" aria-hidden="true" />}
          title="No published articles found"
          description="No announcements matched your search or category filter. Official platform posts appear here once published."
          ctaLabel="Reset Filters"
          ctaHref="/news"
        />
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {posts.map((post, idx) => (
            <Card
              key={post.id}
              interactive
              padding="none"
              className="group flex h-full flex-col overflow-hidden"
            >
              <div className="relative aspect-video w-full overflow-hidden border-b border-white/[0.08] bg-[#14141B]">
                <SafeImage
                  src={post.cover_url || '/images/games/default-news.svg'}
                  fallbackSrc="/images/games/default-news.svg"
                  alt={post.title}
                  fill
                  preload={idx < 3}
                  sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                  className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                />
              </div>

              <div className="flex flex-1 flex-col p-6">
                <div className="flex items-center justify-between gap-2">
                  <Badge variant="purple">
                    {formatNewsCategoryLabel(post.category)}
                  </Badge>
                  <span className="inline-flex items-center gap-1 text-xs text-[#A1A1AA] tabular-nums">
                    <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                    {formatDate(post.published_at || post.created_at)}
                  </span>
                </div>

                <h2 className="mt-3 font-display text-lg font-semibold text-[#F8FAFC] line-clamp-2">
                  <Link href={`/news/${post.slug}`} className="hover:text-[#C4B5FD]">
                    {post.title}
                  </Link>
                </h2>

                <p className="mt-2 text-sm text-[#A1A1AA] line-clamp-3">
                  {post.summary}
                </p>

                <div className="mt-auto pt-4">
                  <Link
                    href={`/news/${post.slug}`}
                    className="inline-flex items-center gap-1 text-sm font-medium text-[#C4B5FD] hover:text-[#F8FAFC]"
                  >
                    Read Article <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

export default function NewsPage({
  searchParams,
}: {
  searchParams: SearchParamsInput;
}) {
  return (
    <div className="esx-container py-12 md:py-16">
      <div className="mb-10 max-w-2xl">
        <p className="label-tracked text-[#C4B5FD]">Official Dispatches</p>
        <h1 className="mt-2 font-display text-3xl md:text-4xl font-bold text-[#F8FAFC]">
          News & Announcements
        </h1>
        <p className="mt-3 text-base text-[#A1A1AA]">
          Stay informed on competitive rulings, tournament circuit announcements, and platform updates.
        </p>
      </div>

      <Suspense
        fallback={
          <div className="space-y-6">
            <Skeleton className="h-24 w-full" />
            <CardGridSkeleton count={6} />
          </div>
        }
      >
        <NewsContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
