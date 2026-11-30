import type { Language, Material, MaterialCategory, RoomLayout } from './types';

export const DEFAULT_LAYOUT: RoomLayout = {
  version: 1,
  width: 8,
  height: 12,
  start: { x: 1, y: 10 },
  key: { x: 5, y: 2 },
  exit: { x: 6, y: 10 },
  walls: [
    { x: 0, y: 0 }, { x: 1, y: 0 }, { x: 2, y: 0 }, { x: 3, y: 0 }, { x: 4, y: 0 }, { x: 5, y: 0 }, { x: 6, y: 0 }, { x: 7, y: 0 },
    { x: 0, y: 1 }, { x: 7, y: 1 }, { x: 0, y: 2 }, { x: 7, y: 2 }, { x: 0, y: 3 }, { x: 7, y: 3 },
    { x: 0, y: 4 }, { x: 7, y: 4 }, { x: 0, y: 5 }, { x: 7, y: 5 }, { x: 0, y: 6 }, { x: 7, y: 6 },
    { x: 0, y: 7 }, { x: 7, y: 7 }, { x: 0, y: 8 }, { x: 7, y: 8 }, { x: 0, y: 9 }, { x: 7, y: 9 },
    { x: 0, y: 10 }, { x: 7, y: 10 }, { x: 0, y: 11 }, { x: 1, y: 11 }, { x: 2, y: 11 }, { x: 3, y: 11 }, { x: 4, y: 11 }, { x: 5, y: 11 }, { x: 6, y: 11 }, { x: 7, y: 11 },
    { x: 3, y: 3 }, { x: 3, y: 4 }, { x: 3, y: 5 }, { x: 5, y: 6 }, { x: 5, y: 7 },
  ],
  traps: [
    { x: 2, y: 8, type: 'spike' },
    { x: 4, y: 9, type: 'saw' },
    { x: 6, y: 4, type: 'fire' },
  ],
};

const materialSets: Array<[MaterialCategory, string[], string[], string[]]> = [
  ['walls', ['Obsidyen Duvar', 'Kristal Duvar', 'Neon Tuğla', 'Ay Taşı', 'Lazer Duvar', 'Buz Duvar', 'Altın Duvar', 'Zehirli Duvar', 'Kale Duvarı', 'Siber Panel', 'Mor Mermer', 'Çelik Plaka', 'Karanlık Blok', 'Göktaşı', 'Hologram Duvar', 'Çatlak Duvar', 'Saklı Geçit', 'Ayna Duvar', 'Kırmızı Tuğla', 'Karanlık Kapı'], ['▦', '▥', '▤', '▧'], ['Ücretsiz', 'Ücretsiz', 'VIP', 'Seviye 3']],
  ['traps', ['Diken', 'Dönen Testere', 'Lazer Taret', 'Ateş Zemini', 'Zehir Bulutu', 'Mıknatıs', 'Düşen Kaya', 'Buz Patlaması', 'Şok Halısı', 'Gölge Pençesi', 'Mayın', 'Hareketli Ok', 'Asit Havuzu', 'Kıvılcım Bobini', 'Kapan', 'Kara Delik', 'Kırmızı Alarm', 'Plazma Hattı', 'Zaman Bombası', 'Hayalet Tuzak', 'Alev Çemberi', 'Kutu Fırlatıcı', 'Sis Perdesi', 'Foton Tuzak', 'Çivili Duvar'], ['▲', '◈', '⚡', '✹', '☠', '✦'], ['Ücretsiz', 'Ücretsiz', 'Premium', 'VIP']],
  ['items', ['Altın Anahtar', 'Gümüş Anahtar', 'Kristal Anahtar', 'Çift Anahtar', 'Kırmızı Anahtar', 'Mavi Anahtar', 'Manyetik Kart', 'Enerji Küresi', 'Kalkan', 'Hız İksiri', 'Görünmezlik', 'Kalp Kutusu', 'Zaman Dondurucu', 'Mini Harita', 'Çapa', 'Şans Jetonu', 'Güç Küpü', 'Gizli Not', 'Çip', 'Teleport Taşı'], ['⚿', '🔑', '◆', '✚', '◉', '✹'], ['Ücretsiz', 'Ücretsiz', 'Premium', 'VIP']],
  ['exits', ['Neon Çıkış', 'Portal Kapısı', 'Kale Kapısı', 'Hologram Çıkış', 'Acil Kaçış', 'Uzay Geçidi', 'Kristal Kapı', 'Gizli Merdiven', 'Ay Kapısı', 'Altın Çıkış', 'Lazer Kapı', 'Çiçek Geçidi', 'Karanlık Portal', 'Kraliyet Kapısı'], ['⎋', '▣', '✧', '⬡', '◉'], ['Ücretsiz', 'Ücretsiz', 'VIP', 'Premium']],
  ['props', ['Sandık', 'Varil', 'Kasa', 'Kablo Kutusu', 'Bayrak', 'Heykel', 'Çeşme', 'Fener', 'Kristal', 'Zincir', 'Kum Saati', 'Kutu Yığını', 'Kaya', 'Ağaç', 'Bitki', 'Kamera', 'Tabela', 'Kırık Robot', 'Taç', 'Kırmızı Düğme'], ['▣', '▤', '◈', '♜', '⚙', '♢'], ['Ücretsiz', 'Ücretsiz', 'Premium', 'VIP']],
  ['effects', ['Mor Parıltı', 'Kıvılcım', 'Duman', 'Yıldız Tozu', 'Gölge', 'Buz Işığı', 'Ateş Işığı', 'Rüzgar', 'Hologram Sis', 'Portal Kıvılcımı', 'Neon Nabız', 'Kraliyet Aura'], ['✦', '✧', '✺', '☄', '❋'], ['Ücretsiz', 'Premium', 'VIP', 'VIP']],
];

export const MATERIALS: Material[] = materialSets.flatMap(([category, names, icons, unlocks]) => names.map((name, index) => ({
  id: `${category}-${index + 1}`,
  name,
  category,
  icon: icons[index % icons.length],
  rarity: (index % 11 === 0 ? 'legendary' : index % 5 === 0 ? 'epic' : index % 3 === 0 ? 'rare' : 'common') as Material['rarity'],
  unlock: unlocks[index % unlocks.length],
})));

export const COUNTRIES = [
  ['TR', 'Türkiye', '🇹🇷'], ['US', 'Amerika Birleşik Devletleri', '🇺🇸'], ['DE', 'Almanya', '🇩🇪'], ['GB', 'Birleşik Krallık', '🇬🇧'], ['FR', 'Fransa', '🇫🇷'], ['ES', 'İspanya', '🇪🇸'], ['IT', 'İtalya', '🇮🇹'], ['NL', 'Hollanda', '🇳🇱'], ['BE', 'Belçika', '🇧🇪'], ['AT', 'Avusturya', '🇦🇹'], ['CH', 'İsviçre', '🇨🇭'], ['SE', 'İsveç', '🇸🇪'], ['NO', 'Norveç', '🇳🇴'], ['DK', 'Danimarka', '🇩🇰'], ['FI', 'Finlandiya', '🇫🇮'], ['PL', 'Polonya', '🇵🇱'], ['CZ', 'Çekya', '🇨🇿'], ['PT', 'Portekiz', '🇵🇹'], ['GR', 'Yunanistan', '🇬🇷'], ['RO', 'Romanya', '🇷🇴'], ['BG', 'Bulgaristan', '🇧🇬'], ['HU', 'Macaristan', '🇭🇺'], ['UA', 'Ukrayna', '🇺🇦'], ['RU', 'Rusya', '🇷🇺'], ['GE', 'Gürcistan', '🇬🇪'], ['AZ', 'Azerbaycan', '🇦🇿'], ['KZ', 'Kazakistan', '🇰🇿'], ['AE', 'Birleşik Arap Emirlikleri', '🇦🇪'], ['SA', 'Suudi Arabistan', '🇸🇦'], ['QA', 'Katar', '🇶🇦'], ['EG', 'Mısır', '🇪🇬'], ['MA', 'Fas', '🇲🇦'], ['ZA', 'Güney Afrika', '🇿🇦'], ['IN', 'Hindistan', '🇮🇳'], ['PK', 'Pakistan', '🇵🇰'], ['BD', 'Bangladeş', '🇧🇩'], ['JP', 'Japonya', '🇯🇵'], ['KR', 'Güney Kore', '🇰🇷'], ['CN', 'Çin', '🇨🇳'], ['TW', 'Tayvan', '🇹🇼'], ['SG', 'Singapur', '🇸🇬'], ['MY', 'Malezya', '🇲🇾'], ['ID', 'Endonezya', '🇮🇩'], ['TH', 'Tayland', '🇹🇭'], ['VN', 'Vietnam', '🇻🇳'], ['PH', 'Filipinler', '🇵🇭'], ['AU', 'Avustralya', '🇦🇺'], ['NZ', 'Yeni Zelanda', '🇳🇿'], ['CA', 'Kanada', '🇨🇦'], ['MX', 'Meksika', '🇲🇽'], ['BR', 'Brezilya', '🇧🇷'], ['AR', 'Arjantin', '🇦🇷'], ['CL', 'Şili', '🇨🇱'], ['CO', 'Kolombiya', '🇨🇴'], ['PE', 'Peru', '🇵🇪'], ['UY', 'Uruguay', '🇺🇾'], ['IL', 'İsrail', '🇮🇱'], ['IR', 'İran', '🇮🇷'], ['IQ', 'Irak', '🇮🇶'], ['IE', 'İrlanda', '🇮🇪'], ['IS', 'İzlanda', '🇮🇸'], ['HR', 'Hırvatistan', '🇭🇷'], ['RS', 'Sırbistan', '🇷🇸'], ['SI', 'Slovenya', '🇸🇮'], ['SK', 'Slovakya', '🇸🇰'], ['LT', 'Litvanya', '🇱🇹'], ['LV', 'Letonya', '🇱🇻'], ['EE', 'Estonya', '🇪🇪'], ['LU', 'Lüksemburg', '🇱🇺'], ['MT', 'Malta', '🇲🇹'], ['CY', 'Kıbrıs', '🇨🇾'], ['AL', 'Arnavutluk', '🇦🇱'], ['BA', 'Bosna Hersek', '🇧🇦'], ['ME', 'Karadağ', '🇲🇪'], ['MK', 'Kuzey Makedonya', '🇲🇰'], ['XK', 'Kosova', '🇽🇰'],
].map(([code, name, flag]) => ({ code, name, flag }));

export const TRANSLATIONS: Record<Language, Record<string, string>> = {
  tr: {
    home: 'Ana Sayfa', community: 'Topluluk', create: 'Oluştur', leaderboard: 'Sıralama', profile: 'Profil', settings: 'Ayarlar', admin: 'Yönetim Paneli',
    play: 'Oyna', createRoom: 'Oda Oluştur', discover: 'Yeni odaları keşfet', popular: 'Popüler odalar', newest: 'Yeni yayınlananlar', viewAll: 'Tümünü gör',
    buildTrapEscape: 'Kur. Tuzakla. Kaç.', heroTitle: 'Kaçışını kanıtla.', heroSubtitle: 'Küçük odalar kur, oyuncuları şaşırt, en hızlı kaçışınla liderliği kap.',
    demoMode: 'Demo Modu', connected: 'Supabase bağlı', online: 'Canlı bağlantı', owner: 'OWNER', king: 'KING', premium: 'PREMIUM', vip: 'VIP',
    materialCount: '120+ malzeme', rooms: 'Odalar', wins: 'Başarı', likes: 'Beğeni', played: 'Oynanan', tries: 'Deneme', clear: 'Geçiş',
    global: 'Global', country: 'Ülkem', rank: 'Sıra', score: 'Puan', language: 'Dil', countryLabel: 'Ülke', save: 'Kaydet', cancel: 'Vazgeç', edit: 'Düzenle', logout: 'Çıkış Yap',
    login: 'Giriş Yap', register: 'Kayıt Ol', email: 'E-posta', password: 'Şifre', username: 'Kullanıcı adı', resetPassword: 'Şifremi unuttum',
    designer: 'Oda Tasarımcısı', test: 'Test Et', publish: 'Yayınla', draft: 'Taslak', selectMaterial: 'Malzeme seç', delete: 'Sil', search: 'Ara',
  },
  en: {
    home: 'Home', community: 'Community', create: 'Create', leaderboard: 'Leaderboard', profile: 'Profile', settings: 'Settings', admin: 'Admin Panel',
    play: 'Play', createRoom: 'Create room', discover: 'Discover new rooms', popular: 'Popular rooms', newest: 'Newly published', viewAll: 'View all',
    buildTrapEscape: 'Build. Trap. Escape.', heroTitle: 'Prove your escape.', heroSubtitle: 'Build tiny rooms, outsmart players and take the lead with the fastest escape.',
    demoMode: 'Demo Mode', connected: 'Supabase connected', online: 'Live connection', owner: 'OWNER', king: 'KING', premium: 'PREMIUM', vip: 'VIP',
    materialCount: '120+ materials', rooms: 'Rooms', wins: 'Wins', likes: 'Likes', played: 'Played', tries: 'Attempts', clear: 'Clears',
    global: 'Global', country: 'My country', rank: 'Rank', score: 'Score', language: 'Language', countryLabel: 'Country', save: 'Save', cancel: 'Cancel', edit: 'Edit', logout: 'Log out',
    login: 'Log in', register: 'Sign up', email: 'Email', password: 'Password', username: 'Username', resetPassword: 'Forgot password',
    designer: 'Room designer', test: 'Test', publish: 'Publish', draft: 'Draft', selectMaterial: 'Select material', delete: 'Delete', search: 'Search',
  },
  de: {
    home: 'Startseite', community: 'Community', create: 'Erstellen', leaderboard: 'Rangliste', profile: 'Profil', settings: 'Einstellungen', admin: 'Admin-Panel',
    play: 'Spielen', createRoom: 'Raum erstellen', discover: 'Neue Räume entdecken', popular: 'Beliebte Räume', newest: 'Neu veröffentlicht', viewAll: 'Alle anzeigen',
    buildTrapEscape: 'Bauen. Fallen. Entkommen.', heroTitle: 'Beweise deine Flucht.', heroSubtitle: 'Baue kleine Räume, überliste Spieler und erobere mit der schnellsten Flucht die Spitze.',
    demoMode: 'Demo-Modus', connected: 'Supabase verbunden', online: 'Live-Verbindung', owner: 'OWNER', king: 'KING', premium: 'PREMIUM', vip: 'VIP',
    materialCount: '120+ Materialien', rooms: 'Räume', wins: 'Siege', likes: 'Gefällt mir', played: 'Gespielt', tries: 'Versuche', clear: 'Abgeschlossen',
    global: 'Global', country: 'Mein Land', rank: 'Rang', score: 'Punkte', language: 'Sprache', countryLabel: 'Land', save: 'Speichern', cancel: 'Abbrechen', edit: 'Bearbeiten', logout: 'Abmelden',
    login: 'Anmelden', register: 'Registrieren', email: 'E-Mail', password: 'Passwort', username: 'Benutzername', resetPassword: 'Passwort vergessen',
    designer: 'Raum-Designer', test: 'Testen', publish: 'Veröffentlichen', draft: 'Entwurf', selectMaterial: 'Material wählen', delete: 'Löschen', search: 'Suchen',
  },
};

export const countryByCode = (code: string) => COUNTRIES.find((country) => country.code === code);
