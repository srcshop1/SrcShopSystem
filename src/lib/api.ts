import type { LeaderboardEntry, Profile, Room, RoomLayout, Tier } from '../types';
import { isSupabaseConfigured, supabase } from './supabase';

const mapCatalogRoom = (row: Record<string, unknown>): Room => ({
  id: String(row.id),
  code: typeof row.code === 'string' ? row.code : undefined,
  title: String(row.title || 'İsimsiz oda'),
  description: String(row.description || ''),
  ownerId: typeof row.owner_id === 'string' ? row.owner_id : undefined,
  owner: String(row.owner_username || 'Oyuncu'),
  ownerTag: row.owner_role === 'owner' ? 'owner' : undefined,
  ownerCountry: typeof row.owner_country === 'string' ? row.owner_country : undefined,
  likes: Number(row.like_count || 0),
  attempts: Number(row.attempt_count || 0),
  clears: Number(row.clear_count || 0),
  difficulty: 'Orta',
  duration: '30 sn',
  accent: '#8c5cff',
  gradient: 'linear-gradient(135deg,#25115f,#10142d)',
  layout: (row.layout && typeof row.layout === 'object' ? row.layout : { version: 1, width: 8, height: 12, start: { x: 1, y: 10 }, key: { x: 5, y: 2 }, exit: { x: 6, y: 10 }, walls: [], traps: [] }) as Room['layout'],
  publishedAt: typeof row.published_at === 'string' ? row.published_at : undefined,
});

export async function fetchPublishedRooms(): Promise<{ rooms: Room[]; source: 'database' | 'fallback'; error?: string }> {
  if (!supabase || !isSupabaseConfigured) return { rooms: [], source: 'database', error: 'Hesap bağlantısı hazır değil.' };
  const { data, error } = await supabase.from('published_room_catalog').select('*').order('published_at', { ascending: false });
  if (error) return { rooms: [], source: 'database', error: error.message };
  return { rooms: (data || []).map((row) => mapCatalogRoom(row as Record<string, unknown>)), source: 'database' };
}

export async function fetchRoomByCode(code: string): Promise<{ room?: Room; error?: string }> {
  if (!supabase || !isSupabaseConfigured) return { error: 'Hesap bağlantısı hazır değil.' };
  const { data, error } = await supabase.from('published_room_catalog').select('*').eq('code', code.trim().toUpperCase()).maybeSingle();
  if (error) return { error: error.message };
  if (!data) return { error: 'Bu kodla yayınlanmış oda bulunamadı.' };
  return { room: mapCatalogRoom(data as Record<string, unknown>) };
}

export async function fetchProfile(userId: string): Promise<Profile | null> {
  if (!supabase) return null;
  const { data, error } = await supabase.from('profiles').select('id,username,country_code,language,avatar_url,global_role,created_at').eq('id', userId).maybeSingle();
  if (error || !data) return null;
  const profile = data as Record<string, unknown>;
  const { data: entitlementRows } = await supabase.from('user_entitlements').select('tier,expires_at').eq('user_id', userId);
  const now = Date.now();
  const activeTiers = (entitlementRows || []).filter((row) => !row.expires_at || new Date(row.expires_at).getTime() > now).map((row) => row.tier);
  const globalRole = profile.global_role === 'owner' ? 'owner' : 'player';
  const premiumUntil = entitlementRows?.find((row) => row.tier === 'premium')?.expires_at || null;
  const vipUntil = entitlementRows?.find((row) => row.tier === 'vip')?.expires_at || null;
  const { data: scores } = await supabase.from('room_completions').select('score').eq('player_id', userId);
  const { count: likeCount } = await supabase.from('room_likes').select('room_id', { count: 'exact', head: true }).eq('user_id', userId);
  const { data: standing } = await supabase.from('global_leaderboard').select('leaderboard_rank, is_global_champion').eq('player_id', userId).maybeSingle();
  const globalRank = standing?.leaderboard_rank ? Number(standing.leaderboard_rank) : undefined;
  const globalChampion = Boolean(standing?.is_global_champion) || globalRank === 1;
  const xp = (scores || []).reduce((total, row) => total + Number(row.score || 0), 0);
  const wins = scores?.length || 0;
  const tier = globalRole === 'owner' ? 'owner' : globalChampion ? 'champion' : activeTiers.includes('vip') ? 'vip' : activeTiers.includes('premium') ? 'premium' : 'none';
  return {
    id: String(profile.id), username: String(profile.username), countryCode: String(profile.country_code || 'TR'),
    language: (profile.language === 'en' || profile.language === 'de' ? profile.language : 'tr'),
    avatarUrl: typeof profile.avatar_url === 'string' ? profile.avatar_url : undefined,
    globalRole, tier, premiumUntil, vipUntil, globalRank, globalChampion,
    xp, level: Math.max(1, Math.floor(xp / 1500) + 1), wins, roomsPlayed: wins, likes: likeCount || 0, createdAt: String(profile.created_at || ''),
  };
}

export async function updateProfile(userId: string, values: { username?: string; country_code?: string; language?: string; avatar_url?: string }): Promise<string | undefined> {
  if (!supabase) return 'Hesap bağlantısı hazır değil.';
  const { error } = await supabase.from('profiles').update(values).eq('id', userId);
  return error?.message;
}

export async function fetchLeaderboards(): Promise<{ global: LeaderboardEntry[]; country: LeaderboardEntry[]; error?: string }> {
  if (!supabase) return { global: [], country: [] };
  const { data, error } = await supabase.from('global_leaderboard').select('*').order('leaderboard_rank', { ascending: true }).limit(100);
  if (error) return { global: [], country: [], error: error.message };
  const global = (data || []).map((row, index) => ({
    rank: Number(row.leaderboard_rank || index + 1), username: String(row.username), countryCode: String(row.country_code || 'TR'), score: Number(row.total_score || 0), wins: Number(row.cleared_room_count || 0), tier: Number(row.leaderboard_rank || index + 1) === 1 ? 'champion' : 'none' as Tier,
  }));
  return { global, country: global };
}

export async function toggleLike(roomId: string, liked: boolean): Promise<string | undefined> {
  if (!supabase) return 'Hesap bağlantısı hazır değil.';
  if (liked) {
    const { error } = await supabase.from('room_likes').delete().eq('room_id', roomId);
    return error?.message;
  }
  const { error } = await supabase.from('room_likes').insert({ room_id: roomId });
  return error?.message;
}

export async function saveRoom(roomId: string | undefined, title: string, description: string, draft: RoomLayout): Promise<{ id?: string; error?: string }> {
  if (!supabase) return { error: 'Hesap bağlantısı hazır değil.' };
  if (roomId) {
    const { data, error } = await supabase.from('rooms').update({ title, description, draft }).eq('id', roomId).select('id,code').single();
    return { id: data?.id, error: error?.message };
  }
  const { data, error } = await supabase.from('rooms').insert({ title, description, draft }).select('id,code').single();
  return { id: data?.id, error: error?.message };
}

export async function publishRoom(roomId: string): Promise<string | undefined> {
  if (!supabase) return 'Hesap bağlantısı hazır değil.';
  const { error } = await supabase.rpc('publish_room', { p_room_id: roomId });
  return error?.message;
}

export async function startGameSession(roomId: string, mode: 'play' | 'owner_test' = 'play'): Promise<{ sessionId?: string; layout?: RoomLayout; error?: string }> {
  if (!supabase) return { error: 'Hesap bağlantısı hazır değil.' };
  const { data, error } = await supabase.functions.invoke('game-session', { body: { action: 'start', roomId, mode } });
  return { sessionId: data?.sessionId, layout: data?.layout, error: error?.message || data?.error };
}

export async function finishGameSession(sessionId: string, moves: string[]): Promise<{ escaped?: boolean; score?: number; error?: string }> {
  if (!supabase) return { error: 'Hesap bağlantısı hazır değil.' };
  const { data, error } = await supabase.functions.invoke('game-session', { body: { action: 'finish', sessionId, moves } });
  return { escaped: data?.escaped, score: data?.score, error: error?.message || data?.error };
}

export async function getAdminProfiles(): Promise<{ data: Array<Record<string, unknown>>; error?: string }> {
  if (!supabase) return { data: [], error: 'Hesap bağlantısı hazır değil.' };
  const { data, error } = await supabase.rpc('get_admin_profiles');
  return { data: (data || []) as Array<Record<string, unknown>>, error: error?.message };
}

export async function grantEntitlement(userId: string, tier: 'premium' | 'vip', expiresAt: string | null): Promise<string | undefined> {
  if (!supabase) return 'Hesap bağlantısı hazır değil.';
  const { error } = await supabase.rpc('grant_user_entitlement', { p_user_id: userId, p_tier: tier, p_expires_at: expiresAt });
  return error?.message;
}

export async function adminUpdateProfile(userId: string, values: { username: string; countryCode: string; language: string; avatarUrl: string }): Promise<string | undefined> {
  if (!supabase) return 'Hesap bağlantısı hazır değil.';
  const { error } = await supabase.rpc('admin_update_profile', {
    p_user_id: userId,
    p_username: values.username,
    p_country_code: values.countryCode,
    p_language: values.language,
    p_avatar_url: values.avatarUrl,
  });
  return error?.message;
}

export async function getAdminRooms(): Promise<{ data: Array<Record<string, unknown>>; error?: string }> {
  if (!supabase) return { data: [], error: 'Hesap bağlantısı hazır değil.' };
  const { data, error } = await supabase.rpc('get_admin_rooms');
  return { data: (data || []) as Array<Record<string, unknown>>, error: error?.message };
}

export async function archiveRoom(roomId: string): Promise<string | undefined> {
  if (!supabase) return 'Hesap bağlantısı hazır değil.';
  const { data, error } = await supabase.rpc('admin_archive_room', { p_room_id: roomId });
  if (error) return error.message;
  return data === true ? undefined : 'Oda bulunamadı.';
}

export async function deleteAccount(username: string, password: string): Promise<string | undefined> {
  if (!supabase) return 'Hesap bağlantısı hazır değil.';
  const { data, error } = await supabase.functions.invoke('delete-account', { body: { confirmUsername: username, password } });
  return error?.message || data?.error;
}
