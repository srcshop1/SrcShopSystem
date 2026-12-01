export type Page = 'home' | 'community' | 'create' | 'leaderboard' | 'profile' | 'settings' | 'admin';
export type Language = 'tr' | 'en' | 'de';
export type Tier = 'none' | 'premium' | 'vip' | 'champion' | 'owner';
export type MaterialCategory = 'walls' | 'traps' | 'items' | 'exits' | 'props' | 'effects';

export type Cell = { x: number; y: number };
export type TrapKind = 'spike' | 'saw' | 'fire';

export type RoomLayout = {
  version: 1;
  width: number;
  height: number;
  start: Cell;
  key: Cell;
  exit: Cell;
  walls: Cell[];
  traps: Array<Cell & { type: TrapKind }>;
};

export type Room = {
  id: string;
  code?: string;
  title: string;
  description: string;
  ownerId?: string;
  owner: string;
  ownerTag?: 'owner' | 'verified';
  ownerCountry?: string;
  likes: number;
  attempts: number;
  clears: number;
  difficulty: 'Kolay' | 'Orta' | 'Zor' | 'Usta';
  duration: string;
  accent: string;
  gradient: string;
  layout: RoomLayout;
  liked?: boolean;
  publishedAt?: string;
};

export type Profile = {
  id: string;
  username: string;
  countryCode: string;
  language: Language;
  avatarUrl?: string;
  globalRole: 'player' | 'owner';
  globalRank?: number;
  globalChampion?: boolean;
  tier: Tier;
  premiumUntil?: string | null;
  vipUntil?: string | null;
  xp: number;
  level: number;
  wins: number;
  roomsPlayed: number;
  likes: number;
  createdAt?: string;
};

export type Material = {
  id: string;
  name: string;
  category: MaterialCategory;
  icon: string;
  rarity: 'common' | 'rare' | 'epic' | 'legendary';
  unlock: string;
};

export type LeaderboardEntry = {
  rank: number;
  username: string;
  countryCode: string;
  score: number;
  wins: number;
  tier: Tier;
  avatarUrl?: string;
};

export type ToastMessage = {
  id: number;
  tone: 'success' | 'info' | 'danger';
  text: string;
};
