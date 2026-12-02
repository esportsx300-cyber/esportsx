import { z } from 'zod';

export const contactMessageSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Please enter your name (at least 2 characters).')
    .max(100, 'Name must be 100 characters or fewer.'),
  email: z.string().trim().email('Please enter a valid email address.').max(160),
  subject: z
    .string()
    .trim()
    .min(4, 'Subject must be at least 4 characters.')
    .max(160, 'Subject must be 160 characters or fewer.'),
  message: z
    .string()
    .trim()
    .min(10, 'Message must be at least 10 characters.')
    .max(2000, 'Message must be 2000 characters or fewer.'),
});

export type ContactMessageInput = z.infer<typeof contactMessageSchema>;
