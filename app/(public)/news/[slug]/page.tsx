import { Suspense } from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, Calendar, ChevronRight, User } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { SafeImage } from '@/components/ui/SafeImage';
import { DetailSkeleton } from '@/components/ui/Skeleton';
import { SafeMarkdown } from '@/components/SafeMarkdown';
import { getNewsBySlug } from '@/lib/data/public';
import { formatDate, formatNewsCategoryLabel } from '@/lib/utils';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const post = await getNewsBySlug(slug);
  if (!post) return { title: 'Article Not Found' };
  return {
    title: post.title,
    description: post.summary,
  };
}

async function NewsArticleContent({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const post = await getNewsBySlug(slug);
  if (!post) notFound();

  return (
    <article className="esx-container py-10 md:py-14 max-w-4xl space-y-8">
      <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-sm text-[#A1A1AA]">
        <Link href="/" className="hover:text-[#F8FAFC]">
          Home
        </Link>
        <ChevronRight className="h-4 w-4" aria-hidden="true" />
        <Link href="/news" className="hover:text-[#F8FAFC]">
          News
        </Link>
        <ChevronRight className="h-4 w-4" aria-hidden="true" />
        <span className="truncate text-[#F8FAFC]">{post.title}</span>
      </nav>

      <header className="space-y-4">
        <div className="flex flex-wrap items-center gap-3">
          <Badge variant="purple">{formatNewsCategoryLabel(post.category)}</Badge>
          <span className="inline-flex items-center gap-1.5 text-sm text-[#A1A1AA] tabular-nums">
            <Calendar className="h-4 w-4" aria-hidden="true" />
            {formatDate(post.published_at || post.created_at)}
          </span>
          {post.author && (
            <span className="inline-flex items-center gap-1.5 text-sm text-[#A1A1AA]">
              <User className="h-4 w-4" aria-hidden="true" />
              {post.author.gamer_tag || post.author.username}
            </span>
          )}
        </div>

        <h1 className="font-display text-3xl md:text-4xl font-bold text-[#F8FAFC]">
          {post.title}
        </h1>
        <p className="text-lg leading-relaxed text-[#A1A1AA]">{post.summary}</p>
      </header>

      <div className="relative aspect-video w-full overflow-hidden rounded-2xl border border-white/[0.08] bg-[#14141B]">
        <SafeImage
          src={post.cover_url || '/images/games/default-news.svg'}
          fallbackSrc="/images/games/default-news.svg"
          alt={post.title}
          fill
          preload
          sizes="(max-width: 1024px) 100vw, 896px"
          className="object-cover"
        />
      </div>

      <div className="rounded-2xl border border-white/[0.08] bg-[#1B1B24] p-6 md:p-10">
        <SafeMarkdown content={post.content} />
      </div>

      <div className="pt-4">
        <Link
          href="/news"
          className="inline-flex items-center gap-2 text-sm font-medium text-[#C4B5FD] hover:text-[#F8FAFC]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to News & Announcements
        </Link>
      </div>
    </article>
  );
}

export default function NewsDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <Suspense fallback={<DetailSkeleton />}>
      <NewsArticleContent params={params} />
    </Suspense>
  );
}
