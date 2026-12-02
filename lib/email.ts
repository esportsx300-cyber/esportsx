import 'server-only';

export interface EmailSendResult {
  sent: boolean;
  reason?: string;
  messageId?: string;
}

export function isEmailDeliveryConfigured(): boolean {
  const apiKey = process.env.EMAIL_PROVIDER_API_KEY?.trim();
  const from = process.env.EMAIL_FROM?.trim();
  return Boolean(apiKey && from);
}

/**
 * Sends transactional email ONLY when a real email provider API key and
 * verified sender address are configured. Never simulates or fakes delivery.
 */
export async function sendTransactionalEmail(params: {
  to: string;
  subject: string;
  text: string;
}): Promise<EmailSendResult> {
  const apiKey = process.env.EMAIL_PROVIDER_API_KEY?.trim();
  const from = process.env.EMAIL_FROM?.trim();

  if (!apiKey || !from) {
    return {
      sent: false,
      reason: 'Email provider is not configured (EMAIL_PROVIDER_API_KEY / EMAIL_FROM unset).',
    };
  }

  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from,
        to: [params.to],
        subject: params.subject,
        text: params.text,
      }),
    });

    if (!response.ok) {
      const errText = await response.text().catch(() => 'Provider rejected request');
      return {
        sent: false,
        reason: `Email provider error (${response.status}): ${errText}`,
      };
    }

    const payload = (await response.json()) as { id?: string };
    return { sent: true, messageId: payload.id };
  } catch (err) {
    return {
      sent: false,
      reason: err instanceof Error ? err.message : 'Network error sending email',
    };
  }
}
