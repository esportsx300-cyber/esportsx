import { z } from 'zod';

export const profileUpdateSchema = z.object({
  username: z
    .string()
    .trim()
    .regex(
      /^[a-zA-Z0-9_]{3,24}$/,
      'Username must be 3–24 characters using letters, numbers, or underscores.'
    ),
  full_name: z.string().trim().max(80).optional().nullable(),
  gamer_tag: z.string().trim().min(2, 'Gamer tag must be at least 2 characters.').max(32),
  bio: z.string().trim().max(500, 'Bio must be 500 characters or fewer.').optional().nullable(),
  avatar_url: z.string().trim().url('Invalid avatar URL.').optional().nullable().or(z.literal('')),
  favorite_games: z.array(z.string().trim().min(1).max(60)).max(12).optional(),
});

export const privacySettingsSchema = z.object({
  show_stats: z.boolean(),
  show_history: z.boolean(),
  allow_team_invites: z.boolean(),
});

export const playerGameIdSchema = z.object({
  game_id: z.string().uuid('Select a valid game.'),
  in_game_name: z
    .string()
    .trim()
    .min(2, 'In-game name must be at least 2 characters.')
    .max(60),
  in_game_id: z
    .string()
    .trim()
    .min(2, 'In-game ID must be at least 2 characters.')
    .max(60),
  region: z.string().trim().max(32).optional().nullable(),
});
