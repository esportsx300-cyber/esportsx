'use client';

import { useState } from 'react';
import { CheckCircle2, Send } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input, Textarea } from '@/components/ui/Input';
import { useToast } from '@/components/ui/Toast';
import { contactMessageSchema } from '@/lib/validators/public';

export function ContactFormClient({
  defaultName = '',
  defaultEmail = '',
}: {
  defaultName?: string;
  defaultEmail?: string;
}) {
  const { toast } = useToast();
  const [name, setName] = useState(defaultName);
  const [email, setEmail] = useState(defaultEmail);
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrors({});

    const check = contactMessageSchema.safeParse({ name, email, subject, message });
    if (!check.success) {
      const nextErrors: Record<string, string> = {};
      for (const issue of check.error.issues) {
        const key = String(issue.path[0] ?? 'form');
        if (!nextErrors[key]) nextErrors[key] = issue.message;
      }
      setErrors(nextErrors);
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(check.data),
      });
      const json = (await res.json()) as {
        error?: string;
        fieldErrors?: Record<string, string[]>;
      };

      if (!res.ok) {
        if (json.fieldErrors) {
          const mapped: Record<string, string> = {};
          for (const [k, msgs] of Object.entries(json.fieldErrors)) {
            if (msgs?.[0]) mapped[k] = msgs[0];
          }
          setErrors(mapped);
        }
        toast({
          variant: 'error',
          title: 'Submission failed',
          description: json.error || 'Could not send your message.',
        });
        return;
      }

      setSubmitted(true);
      setSubject('');
      setMessage('');
      toast({
        variant: 'success',
        title: 'Inquiry Received',
        description: 'Our operations team has logged your support request.',
      });
    } catch {
      toast({
        variant: 'error',
        title: 'Network error',
        description: 'Could not reach support service. Please try again.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <Card padding="lg" className="text-center space-y-4">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#10B981]/15 text-[#10B981]">
          <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
        </div>
        <h2 className="font-display text-xl font-semibold text-[#F8FAFC]">
          Support Ticket Created
        </h2>
        <p className="text-sm text-[#A1A1AA]">
          Thank you for reaching out. Your inquiry has been stored in our admin support queue for review.
        </p>
        <Button type="button" variant="secondary" onClick={() => setSubmitted(false)}>
          Send Another Inquiry
        </Button>
      </Card>
    );
  }

  return (
    <Card padding="lg">
      <form onSubmit={handleSubmit} noValidate className="space-y-5">
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <Input
            label="Full Name"
            name="name"
            autoComplete="name"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            error={errors.name}
            placeholder="Alex Rivera"
          />
          <Input
            label="Email Address"
            name="email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            error={errors.email}
            placeholder="player@example.com"
          />
        </div>

        <Input
          label="Subject"
          name="subject"
          required
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          error={errors.subject}
          placeholder="Tournament dispute, team verification, or account help"
        />

        <Textarea
          label="Message"
          name="message"
          required
          rows={5}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          error={errors.message}
          placeholder="Include relevant tournament slug, match ID, or team name..."
        />

        <Button type="submit" variant="primary" loading={submitting} size="lg">
          <Send className="h-4 w-4" aria-hidden="true" />
          Submit Support Request
        </Button>
      </form>
    </Card>
  );
}
