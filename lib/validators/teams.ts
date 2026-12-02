import { z } from 'zod';

const optionalGameUuid = z.preprocess(
  (v) => (v === '' || v === undefined ? null : v),
  z.string().uuid('Select a primary game.').nullable().optional()
);

export const createTeamSchema = z.object({
  name: z
    .string()
    .trim()
    .min(3, 'Team name must be at least 3 characters.')
    .max(48, 'Team name must be 48 characters or fewer.'),
  tag: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z0-9]{2,8}$/, 'Team tag must be 2–8 alphanumeric characters.'),
  primary_game_id: optionalGameUuid,
  description: z.string().trim().max(400).optional().nullable(),
});

export const updateTeamSchema = z.object({
  name: z.string().trim().min(3).max(48).optional(),
  tag: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z0-9]{2,8}$/)
    .optional(),
  primary_game_id: optionalGameUuid,
  description: z.string().trim().max(400).optional().nullable(),
  logo_url: z.string().trim().url().optional().nullable().or(z.literal('')),
});

export const invitePlayerSchema = z.object({
  identifier: z
    .string()
    .trim()
    .min(2, 'Enter a player username or gamer tag.')
    .max(40),
  proposed_role: z.enum(['co_captain', 'member', 'substitute']),
});

export const updateMemberRoleSchema = z.object({
  userId: z.string().uuid('Invalid member ID.'),
  role: z.enum(['co_captain', 'member', 'substitute']),
});

export const transferOwnershipSchema = z.object({
  newCaptainId: z.string().uuid('Select an active team member.'),
});

export const invitationResponseSchema = z.object({
  accept: z.boolean(),
});

export const registrationCreateSchema = z.object({
  tournamentId: z.string().uuid('Invalid tournament ID.'),
  teamId: z.string().uuid('Invalid team ID.').nullable().optional(),
});
