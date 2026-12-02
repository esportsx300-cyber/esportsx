import { z } from 'zod';

export const adminUserUpdateSchema = z.object({
  role: z.enum(['player', 'organizer', 'moderator', 'admin']).optional(),
  account_status: z.enum(['active', 'suspended', 'banned']).optional(),
});

export const adminGameSchema = z.object({
  name: z.string().trim().min(2, 'Game name is required.').max(80),
  slug: z
    .string()
    .trim()
    .regex(/^[a-z0-9-]+$/, 'Slug must contain lowercase letters, digits, or hyphens.')
    .min(2)
    .max(80)
    .optional(),
  short_code: z.string().trim().min(2, 'Short code is required.').max(12),
  genre: z.string().trim().min(2, 'Genre is required.').max(60),
  description: z.string().trim().min(10, 'Description is required.').max(600),
  game_info: z.string().trim().max(4000).optional().nullable(),
  cover_url: z.string().trim().optional().nullable(),
  icon_url: z.string().trim().optional().nullable(),
  default_team_size: z.coerce.number().int().min(1).max(20),
  supported_formats: z
    .array(
      z.enum([
        'single_elimination',
        'double_elimination',
        'round_robin',
        'swiss',
        'points',
      ])
    )
    .min(1, 'Select at least one supported format.'),
  is_active: z.boolean().default(true),
  sort_order: z.coerce.number().int().min(0).max(999).default(0),
});

export const adminTournamentSchema = z
  .object({
    title: z.string().trim().min(4, 'Title must be at least 4 characters.').max(140),
    slug: z
      .string()
      .trim()
      .regex(/^[a-z0-9-]+$/, 'Slug must be lowercase alphanumeric with hyphens.')
      .optional(),
    game_id: z.string().uuid('Select a valid game.'),
    description: z.string().trim().min(15, 'Description must be at least 15 characters.').max(5000),
    rules: z.string().trim().min(15, 'Ruleset must be at least 15 characters.').max(15000),
    banner_url: z.string().trim().optional().nullable(),
    format: z.enum([
      'single_elimination',
      'double_elimination',
      'round_robin',
      'swiss',
      'points',
    ]),
    registration_type: z.enum(['solo', 'team', 'both']),
    team_size: z.coerce.number().int().min(1).max(20),
    eligibility: z.string().trim().max(500).optional().nullable(),
    prize_pool: z.string().trim().min(1, 'Prize pool is required.').max(100),
    prize_distribution: z
      .array(
        z.object({
          place: z.string().trim().min(1).max(60),
          reward: z.string().trim().min(1).max(60),
        })
      )
      .default([]),
    registration_deadline: z.string().min(1, 'Registration deadline is required.'),
    starts_at: z.string().min(1, 'Start date is required.'),
    ends_at: z.string().min(1, 'End date is required.'),
    max_slots: z.coerce.number().int().min(2).max(512),
    requires_approval: z.boolean().default(false),
    status: z.enum([
      'draft',
      'published',
      'closed',
      'live',
      'completed',
      'archived',
      'cancelled',
    ]),
    is_featured: z.boolean().default(false),
  })
  .refine(
    (data) => {
      const reg = new Date(data.registration_deadline).getTime();
      const start = new Date(data.starts_at).getTime();
      const end = new Date(data.ends_at).getTime();
      return !Number.isNaN(reg) && !Number.isNaN(start) && !Number.isNaN(end) && end >= start && start >= reg;
    },
    {
      message: 'Ensure End Date >= Start Date >= Registration Deadline.',
      path: ['starts_at'],
    }
  );

export const adminRegistrationActionSchema = z.object({
  action: z.enum(['approve', 'reject', 'cancel']),
  rejection_reason: z.string().trim().max(300).optional().nullable(),
});

export const adminMatchCreateSchema = z
  .object({
    tournament_id: z.string().uuid('Select a valid tournament.'),
    round_number: z.coerce.number().int().min(1).max(32),
    match_number: z.coerce.number().int().min(1).max(256),
    stage_name: z.string().trim().min(2, 'Stage name is required.').max(80),
    participant_a_reg_id: z.preprocess(
      (v) => (v === '' ? null : v),
      z.string().uuid('Invalid Participant A').optional().nullable()
    ),
    participant_b_reg_id: z.preprocess(
      (v) => (v === '' ? null : v),
      z.string().uuid('Invalid Participant B').optional().nullable()
    ),
    scheduled_at: z
      .string()
      .min(1, 'Scheduled date/time is required.')
      .refine((v) => !Number.isNaN(new Date(v).getTime()), 'Enter a valid scheduled date/time.'),
    status: z.enum(['scheduled', 'live', 'completed', 'cancelled']).default('scheduled'),
  })
  .refine(
    (data) =>
      !data.participant_a_reg_id ||
      !data.participant_b_reg_id ||
      data.participant_a_reg_id !== data.participant_b_reg_id,
    {
      message: 'Participant A and Participant B cannot be the same entry.',
      path: ['participant_b_reg_id'],
    }
  );

export const adminMatchResultSchema = z
  .object({
    score_a: z.coerce.number().int().min(0).max(9999),
    score_b: z.coerce.number().int().min(0).max(9999),
    winner_reg_id: z.preprocess(
      (v) => (v === '' ? null : v),
      z.string().uuid().nullable().optional()
    ),
    status: z.enum(['scheduled', 'live', 'completed', 'cancelled']),
    result_notes: z.string().trim().max(500).optional().nullable(),
  })
  .refine(
    (data) => data.status !== 'completed' || Boolean(data.winner_reg_id),
    {
      message: 'Select the official match winner before marking Completed.',
      path: ['winner_reg_id'],
    }
  );

export const adminNewsSchema = z.object({
  title: z.string().trim().min(4, 'Title must be at least 4 characters.').max(180),
  slug: z
    .string()
    .trim()
    .regex(/^[a-z0-9-]+$/)
    .optional(),
  category: z.enum([
    'announcement',
    'tournament_update',
    'platform_news',
    'rules_advisory',
  ]),
  summary: z.string().trim().min(10, 'Summary is required.').max(400),
  content: z.string().trim().min(20, 'Article content is required.').max(25000),
  cover_url: z.string().trim().optional().nullable(),
  status: z.enum(['draft', 'published', 'unpublished']),
});

export const adminSupportStatusSchema = z.object({
  status: z.enum(['open', 'in_progress', 'resolved']),
});
