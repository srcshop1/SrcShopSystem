import { useEffect, useMemo, useState } from 'react';
import { Bell, ChevronRight, Crown, Globe2, Hammer, Home, LogIn, LogOut, Menu, PanelLeft, Pencil, Plus, Settings2, ShieldCheck, Sparkles, Trophy, UserRound, Users, X } from 'lucide-react';
import { AuthModal } from './components/AuthModal';
import { Designer } from './components/Designer';
import { AdminPage, CommunityPage, HomePage, LeaderboardPage, ProfilePage, SettingsPage } from './components/Pages';
import { PlayModal } from './components/PlayModal';
import { Avatar, CountryBadge, NeonButton, TierBadge } from './components/ui';
import { TRANSLATIONS } from './data';
import logoUrl from './assets/traproom-logo.png';
import { fetchProfile, fetchPublishedRooms, fetchRoomByCode, toggleLike } from './lib/api';
import { isSupabaseConfigured, onAuthChange, signOut, supabase } from './lib/supabase';
import type { Page, Profile, Room, ToastMessage } from './types';

const navigation: Array<{ page: Page; label: string; icon: typeof Home }> = [
  { page: 'home', label: 'Ana Sayfa', icon: Home },
  { page: 'community', label: 'Topluluk', icon: Globe2 },
  { page: 'create', label: 'Oluştur', icon: Hammer },
  { page: 'leaderboard', label: 'Sıralama', icon: Trophy },
  { page: 'profile', label: 'Profil', icon: UserRound },
];

function App() {
  const [page, setPage] = useState<Page>('home');
  const [profile, setProfile] = useState<Profile | null>(null);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [roomsError, setRoomsError] = useState('');
  const [authOpen, setAuthOpen] = useState(false);
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [activeRoom, setActiveRoom] = useState<Room | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [mobileMenu, setMobileMenu] = useState(false);
  const [profileLoading, setProfileLoading] = useState(isSupabaseConfigured);

  const language = profile?.language || 'tr';
  const t = (key: string) => TRANSLATIONS[language][key] || TRANSLATIONS.tr[key] || key;
  const pushToast = (text: string, tone: ToastMessage['tone'] = 'info') => {
    const id = Date.now() + Math.random(); setToasts((current) => [...current, { id, text, tone }]); window.setTimeout(() => setToasts((current) => current.filter((toast) => toast.id !== id)), 4200);
  };

  useEffect(() => {
    const loadRooms = async () => { const result = await fetchPublishedRooms(); setRooms(result.rooms); if (result.error) setRoomsError(result.error); };
    void loadRooms();
  }, []);

  useEffect(() => {
    if (!supabase) { setProfileLoading(false); return undefined; }
    let mounted = true;
    supabase.auth.getSession().then(async ({ data }) => {
      if (!mounted) return;
      if (data.session?.user) { const loaded = await fetchProfile(data.session.user.id); if (mounted) setProfile(loaded); }
      setProfileLoading(false);
    });
    const unsubscribe = onAuthChange(async (session) => {
      if (!session?.user) { setProfile(null); setProfileLoading(false); return; }
      const loaded = await fetchProfile(session.user.id); if (mounted) { setProfile(loaded); setProfileLoading(false); }
    });
    return () => { mounted = false; unsubscribe?.(); };
  }, []);

  const navigate = (nextPage: Page) => {
    if ((nextPage === 'create' || nextPage === 'profile' || nextPage === 'settings' || nextPage === 'admin') && !profile) { setAuthMode('login'); setAuthOpen(true); pushToast('Bu bölüm için giriş yapmalısın.', 'info'); return; }
    if (nextPage === 'admin' && profile?.globalRole !== 'owner') { pushToast('Yönetim paneli yalnızca OWNER hesabına açık.', 'danger'); return; }
    setPage(nextPage); setMobileMenu(false); window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openAuth = (mode: 'login' | 'register') => { setAuthMode(mode); setAuthOpen(true); };
  const onAuthSuccess = (nextProfile: Profile) => { setProfile(nextProfile); setAuthOpen(false); pushToast(`Hoş geldin, ${nextProfile.username}!`, 'success'); };
  const logout = async () => { await signOut(); if (!isSupabaseConfigured) setProfile(null); else setProfile(null); setPage('home'); pushToast('Güvenli çıkış yapıldı.', 'info'); };
  const play = (room: Room) => { if (!profile && isSupabaseConfigured) { openAuth('login'); pushToast('Oynamak için giriş yapmalısın.', 'info'); return; } setActiveRoom(room); };
  const playByCode = async (code: string) => { if (!profile) { openAuth('login'); pushToast('Oda koduyla oynamak için giriş yapmalısın.', 'info'); return; } const result = await fetchRoomByCode(code); if (result.error || !result.room) pushToast(result.error || 'Oda bulunamadı.', 'danger'); else setActiveRoom(result.room); };
  const like = async (room: Room) => { if (!profile) { openAuth('login'); return; } const nextLiked = !room.liked; setRooms((current) => current.map((item) => item.id === room.id ? { ...item, liked: nextLiked, likes: Math.max(0, item.likes + (nextLiked ? 1 : -1)) } : item)); if (isSupabaseConfigured) { const error = await toggleLike(room.id, Boolean(room.liked)); if (error) { pushToast(error, 'danger'); setRooms((current) => current.map((item) => item.id === room.id ? { ...item, liked: room.liked, likes: room.likes } : item)); } } };

  const activeLabel = useMemo(() => navigation.find((item) => item.page === page)?.label || (page === 'settings' ? 'Ayarlar' : page === 'admin' ? 'Yönetim Paneli' : ''), [page]);
  const owner = profile?.globalRole === 'owner';

  if (profileLoading) return <div className="boot-screen"><img src={logoUrl} alt="TrapRoom" /><span className="spinner spinner-large" /><p>TrapRoom bağlantısı kuruluyor...</p></div>;

  return <div className="app-shell"><aside className={`desktop-sidebar ${mobileMenu ? 'mobile-open' : ''}`}><div className="brand-lockup"><div className="brand-mark">T</div><div><strong>TRAP<span>ROOM</span></strong><small>BUILD. TRAP. ESCAPE.</small></div><button className="mobile-close" onClick={() => setMobileMenu(false)}><X size={18} /></button></div><div className={`connection-pill ${isSupabaseConfigured ? 'is-connected' : 'is-demo'}`}><span className="live-dot" />{isSupabaseConfigured ? 'Supabase bağlı' : 'Demo modu'}<small>{isSupabaseConfigured ? 'Canlı veri' : 'Kurulum bekleniyor'}</small></div><nav className="side-nav"><span className="nav-label">MENÜ</span>{navigation.map((item) => { const Icon = item.icon; return <button key={item.page} className={page === item.page ? 'active' : ''} onClick={() => navigate(item.page)}><Icon size={18} /><span>{t(item.page)}</span>{item.page === 'create' && <span className="nav-new">NEW</span>}</button>; })}<span className="nav-label nav-label-space">HESAP</span><button className={page === 'settings' ? 'active' : ''} onClick={() => navigate('settings')}><Settings2 size={18} /><span>{t('settings')}</span></button>{owner && <button className={`owner-nav ${page === 'admin' ? 'active' : ''}`} onClick={() => navigate('admin')}><Crown size={18} /><span>{t('admin')}</span><span className="owner-dot">✦</span></button>}</nav><div className="sidebar-bottom"><div className="sidebar-promo"><Sparkles size={20} /><div><strong>Yeni güncelleme</strong><small>120+ malzemeyi keşfet.</small></div><ChevronRight size={15} /></div>{profile ? <button className="sidebar-profile" onClick={() => navigate('profile')}><Avatar name={profile.username} avatarUrl={profile.avatarUrl} tier={profile.tier} size="sm" /><span><strong>{profile.username}</strong><small>{owner ? 'Owner hesabı' : 'Seviye ' + profile.level}</small></span><ChevronRight size={15} /></button> : <NeonButton variant="secondary" onClick={() => openAuth('login')} icon={<LogIn size={16} />}>Giriş yap</NeonButton>}</div></aside><main className="main-content"><header className="topbar"><div className="topbar-left"><button className="menu-trigger" onClick={() => setMobileMenu(true)}><Menu size={21} /></button><div className="breadcrumb"><span>TrapRoom</span><ChevronRight size={14} /><strong>{activeLabel}</strong></div></div><div className="topbar-actions"><div className={`topbar-status ${isSupabaseConfigured ? 'connected' : ''}`}><span className="live-dot" />{isSupabaseConfigured ? 'Canlı' : 'Demo'}</div><button className="topbar-icon"><Bell size={18} /><i /></button>{profile ? <button className="topbar-user" onClick={() => navigate('profile')}><Avatar name={profile.username} avatarUrl={profile.avatarUrl} tier={profile.tier} size="sm" /><span>{profile.username}</span><ChevronRight size={14} /></button> : <button className="topbar-login" onClick={() => openAuth('login')}><LogIn size={16} /> Giriş</button>}</div></header>{roomsError && isSupabaseConfigured && <div className="setup-banner"><ShieldCheck size={17} /><span>Supabase bağlantısı var, ancak veritabanı tabloları henüz hazır değil. Migration’ı uygulayınca canlı odalar görünecek.</span><button onClick={() => setRoomsError('')}>×</button></div>}<div className="page-wrap">{page === 'home' && <HomePage rooms={rooms} profile={profile} connected={isSupabaseConfigured} onNavigate={navigate} onPlay={play} onLike={like} t={t} />}{page === 'community' && <CommunityPage rooms={rooms} onPlay={play} onLike={like} onNavigate={navigate} onPlayByCode={playByCode} />}{page === 'create' && profile && <Designer profile={profile} onToast={pushToast} onSaved={() => pushToast('Oda taslağın kaydedildi.', 'success')} />}{page === 'leaderboard' && <LeaderboardPage profile={profile} connected={isSupabaseConfigured} onToast={pushToast} />}{page === 'profile' && profile && <ProfilePage profile={profile} onProfileChange={setProfile} onToast={pushToast} onAuth={() => openAuth('login')} onLogout={logout} />}{page === 'settings' && profile && <SettingsPage profile={profile} onProfileChange={setProfile} onToast={pushToast} />}{page === 'admin' && profile && owner && <AdminPage profile={profile} onToast={pushToast} />}</div><footer className="site-footer"><span>TrapRoom © 2026</span><span>Adil oyun • Gerçek skor • Kendi odan</span><span className="footer-status"><span className="live-dot" /> {isSupabaseConfigured ? 'Supabase bağlantısı aktif' : 'Demo arayüzü'}</span></footer></main><nav className="mobile-nav">{navigation.slice(0, 5).map((item) => { const Icon = item.icon; return <button key={item.page} className={page === item.page ? 'active' : ''} onClick={() => navigate(item.page)}><Icon size={19} /><small>{t(item.page)}</small></button>; })}</nav>{authOpen && <AuthModal initialMode={authMode} language={language} onClose={() => setAuthOpen(false)} onSuccess={onAuthSuccess} onToast={pushToast} />}{activeRoom && <PlayModal room={activeRoom} onClose={() => setActiveRoom(null)} onToast={pushToast} />}{toasts.length > 0 && <div className="toast-stack">{toasts.map((toast) => <div className={`toast toast-${toast.tone}`} key={toast.id}><span>{toast.tone === 'success' ? '✓' : toast.tone === 'danger' ? '!' : 'i'}</span><p>{toast.text}</p><button onClick={() => setToasts((current) => current.filter((item) => item.id !== toast.id))}><X size={14} /></button></div>)}</div>}</div>;
}

export default App;
