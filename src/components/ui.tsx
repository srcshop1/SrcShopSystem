import { Heart, Play, ShieldCheck, Sparkles, Star, Trophy, Zap } from 'lucide-react';
import type { CSSProperties, ReactNode } from 'react';
import type { Room, Tier } from '../types';
import { countryByCode } from '../data';

export const formatNumber = (value: number) => new Intl.NumberFormat('tr-TR', { notation: value > 9999 ? 'compact' : 'standard', maximumFractionDigits: 1 }).format(value);

export function CountryBadge({ code }: { code?: string }) {
  const country = countryByCode(code || 'TR');
  return <span className="country-badge" title={country?.name}>{country?.flag || '🌐'} <small>{code || 'TR'}</small></span>;
}

export function TierBadge({ tier, compact = false }: { tier?: Tier; compact?: boolean }) {
  if (!tier || tier === 'none') return null;
  const labels = { owner: 'OWNER', vip: 'VIP', premium: 'PREMIUM', champion: 'GLOBAL #1' };
  const icons = { owner: '♛', vip: '◆', premium: '✦', champion: '♛' };
  return <span className={`tier-badge tier-${tier} ${compact ? 'is-compact' : ''}`}><span>{icons[tier]}</span>{labels[tier]}</span>;
}

export function Avatar({ name, avatarUrl, tier = 'none', size = 'md' }: { name: string; avatarUrl?: string; tier?: Tier; size?: 'sm' | 'md' | 'lg' }) {
  return <div className={`avatar avatar-${size} ${tier !== 'none' ? `avatar-${tier}` : ''}`}>
    {avatarUrl ? <img src={avatarUrl} alt="" /> : <span>{name.slice(0, 1).toUpperCase()}</span>}
    {(tier === 'owner' || tier === 'champion') && <span className="avatar-crown">♛</span>}
  </div>;
}

export function NeonButton({ children, variant = 'primary', icon, onClick, type = 'button', disabled = false, className = '' }: { children: ReactNode; variant?: 'primary' | 'secondary' | 'ghost' | 'danger' | 'gold'; icon?: ReactNode; onClick?: () => void; type?: 'button' | 'submit'; disabled?: boolean; className?: string }) {
  return <button type={type} className={`neon-button button-${variant} ${className}`} onClick={onClick} disabled={disabled}>{icon}{children}</button>;
}

export function StatPill({ icon, value, label, tone = 'purple' }: { icon: ReactNode; value: string | number; label: string; tone?: 'purple' | 'green' | 'gold' | 'pink' }) {
  return <div className={`stat-pill tone-${tone}`}><span className="stat-icon">{icon}</span><span><strong>{value}</strong><small>{label}</small></span></div>;
}

export function SectionHeading({ eyebrow, title, action, onAction }: { eyebrow?: string; title: string; action?: string; onAction?: () => void }) {
  return <div className="section-heading"><div>{eyebrow && <span className="eyebrow">{eyebrow}</span>}<h2>{title}</h2></div>{action && <button className="text-button" onClick={onAction}>{action} <span>›</span></button>}</div>;
}

export function RoomMap({ room, large = false }: { room: Room; large?: boolean }) {
  const layout = room.layout;
  const walls = new Set(layout.walls.map((cell) => `${cell.x}:${cell.y}`));
  const traps = new Map(layout.traps.map((cell) => [`${cell.x}:${cell.y}`, cell.type]));
  const cells = Array.from({ length: layout.width * layout.height }, (_, index) => ({ x: index % layout.width, y: Math.floor(index / layout.width) }));
  return <div className={`room-map ${large ? 'room-map-large' : ''}`} style={{ '--map-accent': room.accent, gridTemplateColumns: `repeat(${layout.width}, 1fr)` } as CSSProperties}>
    {cells.map((cell) => {
      const key = `${cell.x}:${cell.y}`;
      const isWall = walls.has(key);
      const isTrap = traps.has(key);
      const isKey = cell.x === layout.key.x && cell.y === layout.key.y;
      const isExit = cell.x === layout.exit.x && cell.y === layout.exit.y;
      const isStart = cell.x === layout.start.x && cell.y === layout.start.y;
      return <span key={key} className={`map-cell ${isWall ? 'cell-wall' : ''} ${isTrap ? 'cell-trap' : ''} ${isKey ? 'cell-key' : ''} ${isExit ? 'cell-exit' : ''} ${isStart ? 'cell-start' : ''}`}>
        {isTrap ? (traps.get(key) === 'fire' ? '✹' : traps.get(key) === 'saw' ? '◈' : '▲') : isKey ? '⚿' : isExit ? '⎋' : isStart ? '•' : ''}
      </span>;
    })}
  </div>;
}

export function RoomCard({ room, onPlay, onLike, featured = false }: { room: Room; onPlay: () => void; onLike?: () => void; featured?: boolean }) {
  const rate = room.attempts ? Math.round((room.clears / room.attempts) * 100) : 0;
  return <article className={`room-card ${featured ? 'room-card-featured' : ''}`} style={{ '--room-accent': room.accent, '--room-gradient': room.gradient } as CSSProperties}>
    <div className="room-cover"><RoomMap room={room} /><span className={`difficulty difficulty-${room.difficulty.toLowerCase()}`}>{room.difficulty}</span><button className={`heart-button ${room.liked ? 'liked' : ''}`} onClick={onLike} aria-label="Beğen"><Heart size={16} fill={room.liked ? 'currentColor' : 'none'} /></button><button className="cover-play" onClick={onPlay}><Play size={16} fill="currentColor" /></button></div>
    <div className="room-card-body"><div className="room-title-line"><div><h3>{room.title}</h3><p>{room.description}</p></div><span className="duration-chip">◷ {room.duration}</span></div><div className="room-owner"><Avatar name={room.owner} tier={room.ownerTag === 'owner' ? 'owner' : 'none'} size="sm" /><span>{room.owner}</span>{room.ownerTag === 'verified' && <ShieldCheck size={13} className="verified-icon" />}{room.ownerTag === 'owner' && <TierBadge tier="owner" compact />}<CountryBadge code={room.ownerCountry} /></div><div className="room-card-footer"><span><Play size={13} /> {formatNumber(room.attempts)}</span><span><Heart size={13} /> {room.likes}%</span><span><Sparkles size={13} /> {rate}% geçti</span><button className="mini-play" onClick={onPlay}>Oyna <span>›</span></button></div></div>
  </article>;
}

export function EmptyState({ icon, title, text, action }: { icon: ReactNode; title: string; text: string; action?: ReactNode }) {
  return <div className="empty-state"><div className="empty-icon">{icon}</div><h3>{title}</h3><p>{text}</p>{action}</div>;
}

export function Tag({ children, tone = 'purple' }: { children: ReactNode; tone?: 'purple' | 'green' | 'gold' | 'pink' | 'muted' }) {
  return <span className={`small-tag tag-${tone}`}>{children}</span>;
}

export function LeaderboardMedal({ rank }: { rank: number }) {
  return rank === 1 ? <span className="rank-medal rank-gold"><Trophy size={17} fill="currentColor" /></span> : rank === 2 ? <span className="rank-medal rank-silver">2</span> : rank === 3 ? <span className="rank-medal rank-bronze">3</span> : <span className="rank-number">{rank}</span>;
}

export function QuickBadge({ icon, title, text, tone = 'purple' }: { icon: ReactNode; title: string; text: string; tone?: string }) {
  return <div className={`quick-badge quick-${tone}`}><span>{icon}</span><div><strong>{title}</strong><small>{text}</small></div></div>;
}

export const IconSpark = () => <Zap size={15} fill="currentColor" />;
