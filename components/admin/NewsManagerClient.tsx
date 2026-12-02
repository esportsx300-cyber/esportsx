'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Edit3, Newspaper, Plus, Trash2, Upload } from 'lucide-react';
import { DataTable, type DataTableColumn } from '@/components/admin/DataTable';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input, Select, Textarea } from '@/components/ui/Input';
import { ConfirmModal, Modal } from '@/components/ui/Modal';
import { useToast } from '@/components/ui/Toast';
import { createBrowserSupabaseClient } from '@/lib/supabase/client';
import { adminNewsSchema } from '@/lib/validators/admin';
import { formatDate, formatNewsCategoryLabel, slugify } from '@/lib/utils';
import type { NewsCategory, NewsPost, NewsStatus } from '@/types/database';

export function NewsManagerClient({ posts }: { posts: NewsPost[] }) {
  const router = useRouter();
  const { toast } = useToast();

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<NewsPost | null>(null);
  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [category, setCategory] = useState<NewsCategory>('announcement');
  const [summary, setSummary] = useState('');
  const [content, setContent] = useState('');
  const [coverUrl, setCoverUrl] = useState('');
  const [status, setStatus] = useState<NewsStatus>('draft');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<NewsPost | null>(null);
  const [deleting, setDeleting] = useState(false);

  const openCreate = () => {
    setEditing(null);
    setTitle('');
    setSlug('');
    setCategory('announcement');
    setSummary('');
    setContent('');
    setCoverUrl('');
    setStatus('draft');
    setErrors({});
    setModalOpen(true);
  };

  const openEdit = (post: NewsPost) => {
    setEditing(post);
    setTitle(post.title);
    setSlug(post.slug);
    setCategory(post.category);
    setSummary(post.summary);
    setContent(post.content);
    setCoverUrl(post.cover_url ?? '');
    setStatus(post.status);
    setErrors({});
    setModalOpen(true);
  };

  const handleCoverUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const supabase = createBrowserSupabaseClient();
    if (!supabase) return;

    setUploading(true);
    try {
      const ext = file.name.split('.').pop()?.toLowerCase() || 'png';
      const path = `news-${Date.now()}.${ext}`;
      const { error } = await supabase.storage
        .from('news-images')
        .upload(path, file, { upsert: true });
      if (error) {
        toast({ variant: 'error', title: 'Upload failed', description: error.message });
        return;
      }
      const {
        data: { publicUrl },
      } = supabase.storage.from('news-images').getPublicUrl(path);
      setCoverUrl(publicUrl);
      toast({ variant: 'success', title: 'Cover uploaded to news-images' });
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrors({});

    const parsed = adminNewsSchema.safeParse({
      title,
      slug: slug.trim() || slugify(title),
      category,
      summary,
      content,
      cover_url: coverUrl || null,
      status,
    });

    if (!parsed.success) {
      const next: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const k = String(issue.path[0] ?? 'form');
        if (!next[k]) next[k] = issue.message;
      }
      setErrors(next);
      return;
    }

    setSaving(true);
    try {
      const res = await fetch(
        editing ? `/api/admin/news/${editing.id}` : '/api/admin/news',
        {
          method: editing ? 'PATCH' : 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(parsed.data),
        }
      );
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        toast({
          variant: 'error',
          title: 'Save failed',
          description: json.error,
        });
        return;
      }
      toast({
        variant: 'success',
        title: editing ? 'Article Updated' : 'Article Saved',
      });
      setModalOpen(false);
      router.refresh();
    } finally {
      setSaving(false);
    }
  };

  const handleTogglePublish = async (post: NewsPost) => {
    const nextStatus: NewsStatus =
      post.status === 'published' ? 'unpublished' : 'published';
    const res = await fetch(`/api/admin/news/${post.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: nextStatus }),
    });
    if (res.ok) {
      toast({
        variant: 'success',
        title: nextStatus === 'published' ? 'Article Published' : 'Article Unpublished',
      });
      router.refresh();
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/admin/news/${deleteTarget.id}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        toast({ variant: 'info', title: 'Article deleted' });
        setDeleteTarget(null);
        router.refresh();
      }
    } finally {
      setDeleting(false);
    }
  };

  const columns: DataTableColumn<NewsPost>[] = [
    {
      key: 'title',
      header: 'Article',
      sortValue: (p) => p.title,
      render: (p) => (
        <div>
          <p className="font-semibold text-[#F8FAFC] line-clamp-1">{p.title}</p>
          <p className="text-xs text-[#A1A1AA]">/{p.slug}</p>
        </div>
      ),
    },
    {
      key: 'category',
      header: 'Category',
      sortValue: (p) => p.category,
      render: (p) => (
        <Badge variant="purple">{formatNewsCategoryLabel(p.category)}</Badge>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      sortValue: (p) => p.status,
      render: (p) => (
        <Badge
          variant={
            p.status === 'published'
              ? 'success'
              : p.status === 'draft'
                ? 'warning'
                : 'default'
          }
        >
          {p.status}
        </Badge>
      ),
    },
    {
      key: 'date',
      header: 'Published',
      sortValue: (p) => p.published_at || p.created_at,
      render: (p) => (
        <span className="text-xs text-[#A1A1AA] tabular-nums">
          {formatDate(p.published_at || p.created_at)}
        </span>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (p) => (
        <div className="inline-flex items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            onClick={() => void handleTogglePublish(p)}
          >
            {p.status === 'published' ? 'Unpublish' : 'Publish'}
          </Button>
          <Button size="sm" variant="secondary" onClick={() => openEdit(p)}>
            <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
            Edit
          </Button>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => setDeleteTarget(p)}
            aria-label={`Delete ${p.title}`}
          >
            <Trash2 className="h-3.5 w-3.5 text-[#EF4444]" aria-hidden="true" />
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="label-tracked text-[#3B82F6]">Editorial CMS</p>
          <h1 className="mt-1 font-display text-2xl md:text-3xl font-bold text-[#F8FAFC]">
            News & Announcements
          </h1>
        </div>
        <Button variant="primary" onClick={openCreate}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          New Article
        </Button>
      </div>

      <DataTable
        data={posts}
        columns={columns}
        rowKey={(p) => p.id}
        searchPlaceholder="Search headlines or summaries..."
        searchValue={(p) => `${p.title} ${p.summary} ${p.slug}`}
        filterLabel="Publication Status"
        filterOptions={[
          { value: 'published', label: 'Published' },
          { value: 'draft', label: 'Draft' },
          { value: 'unpublished', label: 'Unpublished' },
        ]}
        filterValue={(p) => p.status}
        emptyIcon={<Newspaper className="h-6 w-6" aria-hidden="true" />}
        emptyTitle="No articles created yet"
        caption="News CMS management table"
      />

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Article' : 'Create Article'}
        maxWidthClass="max-w-2xl"
      >
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <Input
            label="Headline"
            required
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              if (!editing) setSlug(slugify(e.target.value));
            }}
            error={errors.title}
          />

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Input
              label="Slug"
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              error={errors.slug}
            />
            <Select
              label="Category"
              value={category}
              onChange={(e) => setCategory(e.target.value as NewsCategory)}
            >
              <option value="announcement">Announcement</option>
              <option value="tournament_update">Tournament Update</option>
              <option value="platform_news">Platform News</option>
              <option value="rules_advisory">Rules Advisory</option>
            </Select>
            <Select
              label="Status"
              value={status}
              onChange={(e) => setStatus(e.target.value as NewsStatus)}
            >
              <option value="draft">Draft</option>
              <option value="published">Published</option>
              <option value="unpublished">Unpublished</option>
            </Select>
          </div>

          <Textarea
            label="Summary"
            required
            rows={2}
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
            error={errors.summary}
          />

          <Textarea
            label="Article Content (Markdown)"
            required
            rows={6}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            error={errors.content}
          />

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-[1fr_auto] items-end">
            <Input
              label="Cover Image URL"
              value={coverUrl}
              onChange={(e) => setCoverUrl(e.target.value)}
              placeholder="/images/games/default-news.svg"
            />
            <label className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-white/15 bg-[#14141B] px-4 py-2 text-xs font-semibold text-[#F8FAFC] cursor-pointer">
              <Upload className="h-4 w-4 text-[#C4B5FD]" aria-hidden="true" />
              {uploading ? 'Uploading...' : 'Upload Image'}
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={handleCoverUpload}
                disabled={uploading}
                className="visually-hidden"
              />
            </label>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <Button type="button" variant="secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" loading={saving}>
              Save Article
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Article?"
        description={`Permanently delete "${deleteTarget?.title ?? ''}"? This cannot be undone.`}
        confirmLabel="Delete Article"
        loading={deleting}
      />
    </div>
  );
}
