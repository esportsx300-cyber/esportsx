export type UserRole = 'player' | 'organizer' | 'moderator' | 'admin';
export type AccountStatus = 'active' | 'suspended' | 'banned';
export type TeamMemberRole = 'captain' | 'co_captain' | 'member' | 'substitute';
export type ProposedTeamRole = 'co_captain' | 'member' | 'substitute';
export type InvitationStatus = 'pending' | 'accepted' | 'declined' | 'expired';
export type TournamentFormat =
  | 'single_elimination'
  | 'double_elimination'
  | 'round_robin'
  | 'swiss'
  | 'points';
export type RegistrationType = 'solo' | 'team' | 'both';
export type TournamentStatus =
  | 'draft'
  | 'published'
  | 'closed'
  | 'live'
  | 'completed'
  | 'archived'
  | 'cancelled';
export type RegistrationStatus =
  | 'submitted'
  | 'pending'
  | 'approved'
  | 'rejected'
  | 'cancelled';
export type MatchStatus = 'scheduled' | 'live' | 'completed' | 'cancelled';
export type NewsCategory =
  | 'announcement'
  | 'tournament_update'
  | 'platform_news'
  | 'rules_advisory';
export type NewsStatus = 'draft' | 'published' | 'unpublished';
export type NotificationType =
  | 'registration'
  | 'team_invite'
  | 'match_schedule'
  | 'match_result'
  | 'announcement'
  | 'account';
export type ContactStatus = 'open' | 'in_progress' | 'resolved';

export interface PrivacySettings {
  show_stats: boolean;
  show_history: boolean;
  allow_team_invites: boolean;
}

export interface Profile {
  id: string;
  username: string;
  email: string;
  full_name: string | null;
  gamer_tag: string | null;
  avatar_url: string | null;
  bio: string | null;
  favorite_games: string[];
  role: UserRole;
  account_status: AccountStatus;
  privacy_settings: PrivacySettings;
  created_at: string;
  updated_at: string;
}

export type PublicProfile = Omit<Profile, 'email'>;

export interface PlayerGameId {
  id: string;
  user_id: string;
  game_id: string;
  in_game_name: string;
  in_game_id: string;
  region: string | null;
  created_at: string;
  game?: Game | null;
}

export interface Game {
  id: string;
  name: string;
  slug: string;
  short_code: string;
  genre: string;
  description: string;
  game_info: string | null;
  cover_url: string | null;
  icon_url: string | null;
  default_team_size: number;
  supported_formats: TournamentFormat[];
  is_active: boolean;
  sort_order: number;
  is_demo: boolean;
  created_at: string;
  updated_at: string;
}

export interface Team {
  id: string;
  name: string;
  slug: string;
  tag: string;
  logo_url: string | null;
  description: string | null;
  primary_game_id: string | null;
  captain_id: string;
  is_demo: boolean;
  created_at: string;
  updated_at: string;
  primary_game?: Game | null;
  captain?: PublicProfile | null;
}

export interface TeamMember {
  id: string;
  team_id: string;
  user_id: string;
  role: TeamMemberRole;
  joined_at: string;
  profile?: PublicProfile | null;
}

export interface TeamInvitation {
  id: string;
  team_id: string;
  invited_user_id: string;
  invited_by: string;
  proposed_role: ProposedTeamRole;
  status: InvitationStatus;
  created_at: string;
  responded_at: string | null;
  team?: Team | null;
  invited_user?: PublicProfile | null;
  inviter?: PublicProfile | null;
}

export interface PrizeTier {
  place: string;
  reward: string;
}

export interface RosterSnapshotMember {
  user_id: string;
  username: string;
  gamer_tag: string | null;
  role: string;
}

export interface Tournament {
  id: string;
  title: string;
  slug: string;
  game_id: string;
  created_by: string | null;
  description: string;
  rules: string;
  banner_url: string | null;
  format: TournamentFormat;
  registration_type: RegistrationType;
  team_size: number;
  eligibility: string | null;
  prize_pool: string;
  prize_distribution: PrizeTier[];
  registration_deadline: string;
  starts_at: string;
  ends_at: string;
  max_slots: number;
  requires_approval: boolean;
  status: TournamentStatus;
  is_featured: boolean;
  is_demo: boolean;
  created_at: string;
  updated_at: string;
  game?: Game | null;
  filled_slots?: number;
}

export interface TournamentRegistration {
  id: string;
  tournament_id: string;
  user_id: string;
  team_id: string | null;
  roster_snapshot: RosterSnapshotMember[];
  status: RegistrationStatus;
  rejection_reason: string | null;
  reviewed_by: string | null;
  reviewed_at: string | null;
  created_at: string;
  updated_at: string;
  profile?: PublicProfile | null;
  team?: Team | null;
  tournament?: Tournament | null;
}

export interface MatchParticipantSummary {
  registration_id: string;
  display_name: string;
  tag: string | null;
  team_slug: string | null;
  username: string | null;
}

export interface Match {
  id: string;
  tournament_id: string;
  game_id: string;
  round_number: number;
  match_number: number;
  stage_name: string;
  participant_a_reg_id: string | null;
  participant_b_reg_id: string | null;
  winner_reg_id: string | null;
  score_a: number | null;
  score_b: number | null;
  scheduled_at: string;
  completed_at: string | null;
  status: MatchStatus;
  result_notes: string | null;
  updated_by: string | null;
  is_demo: boolean;
  created_at: string;
  updated_at: string;
  tournament?: Pick<Tournament, 'id' | 'title' | 'slug' | 'format'> | null;
  game?: Pick<Game, 'id' | 'name' | 'slug' | 'short_code' | 'cover_url'> | null;
  participant_a?: MatchParticipantSummary | null;
  participant_b?: MatchParticipantSummary | null;
}

export interface TournamentStanding {
  id: string;
  tournament_id: string;
  registration_id: string;
  matches_played: number;
  wins: number;
  losses: number;
  points: number;
  placement: number | null;
  updated_at: string;
  participant?: MatchParticipantSummary | null;
}

export interface LeaderboardEntry {
  rank: number;
  entity_id: string;
  entity_type: 'player' | 'team';
  name: string;
  slug_or_username: string;
  subtitle: string | null;
  avatar_or_logo: string | null;
  points: number;
  wins: number;
  matches_played: number;
  win_rate: number;
}

export interface NewsPost {
  id: string;
  title: string;
  slug: string;
  category: NewsCategory;
  summary: string;
  content: string;
  cover_url: string | null;
  status: NewsStatus;
  author_id: string | null;
  published_at: string | null;
  is_demo: boolean;
  created_at: string;
  updated_at: string;
  author?: Pick<PublicProfile, 'id' | 'username' | 'gamer_tag' | 'avatar_url'> | null;
}

export interface Notification {
  id: string;
  user_id: string;
  type: NotificationType;
  title: string;
  message: string;
  link_url: string | null;
  is_read: boolean;
  created_at: string;
}

export interface ContactMessage {
  id: string;
  user_id: string | null;
  name: string;
  email: string;
  subject: string;
  message: string;
  status: ContactStatus;
  created_at: string;
}

export interface AdminAuditLog {
  id: string;
  actor_id: string;
  actor_role: UserRole;
  action: string;
  entity_type: string;
  entity_id: string | null;
  details: Record<string, unknown>;
  created_at: string;
  actor?: Pick<PublicProfile, 'id' | 'username' | 'gamer_tag'> | null;
}
