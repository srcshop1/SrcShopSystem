import { useMemo, useState } from 'react';
import { Check, ChevronDown, Eraser, Grid3X3, Hammer, LockKeyhole, Play, RotateCcw, Save, Search, Sparkles, Trash2, WandSparkles } from 'lucide-react';
import { DEFAULT_LAYOUT, MATERIALS } from '../data';
import { publishRoom, saveRoom } from '../lib/api';
import { isSupabaseConfigured } from '../lib/supabase';
import type { MaterialCategory, Profile, Room, RoomLayout } from '../types';
import { NeonButton, Tag } from './ui';
import { PlayModal } from './PlayModal';

const categories: Array<{ key: MaterialCategory; label: string; icon: string }> = [
  { key: 'walls', label: 'Duvar', icon: '▦' }, { key: 'traps', label: 'Tuzaklar', icon: '▲' }, { key: 'items', label: 'Eşyalar', icon: '⚿' }, { key: 'exits', label: 'Çıkış', icon: '⎋' }, { key: 'props', label: 'Dekor', icon: '▣' }, { key: 'effects', label: 'Efekt', icon: '✦' },
];

function validLayout(layout: RoomLayout) {
  const occupied = new Set<string>();
  const key = (cell: { x: number; y: number }) => `${cell.x}:${cell.y}`;
  for (const cell of [layout.start, layout.key, layout.exit, ...layout.walls, ...layout.traps]) {
    if (occupied.has(key(cell))) return 'Başlangıç, anahtar, çıkış ve nesneler üst üste gelemez.';
    occupied.add(key(cell));
  }
  if (layout.walls.length < 1) return 'En az bir duvar yerleştir.';
  if (layout.traps.length < 2) return 'En az iki görünür tuzak yerleştir.';
  return undefined;
}

export function Designer({ profile, onToast, onSaved }: { profile: Profile; onToast: (text: string, tone?: 'success' | 'info' | 'danger') => void; onSaved?: () => void }) {
  const [title, setTitle] = useState('Yeni Tuzak Odası');
  const [description, setDescription] = useState('Anahtarı bul ve çıkışa ulaş.');
  const [layout, setLayout] = useState<RoomLayout>(JSON.parse(JSON.stringify(DEFAULT_LAYOUT)) as RoomLayout);
  const [decorations, setDecorations] = useState<Record<string, string>>({});
  const [category, setCategory] = useState<MaterialCategory>('walls');
  const [selected, setSelected] = useState(MATERIALS[0]);
  const [search, setSearch] = useState('');
  const [roomId, setRoomId] = useState<string>();
  const [tested, setTested] = useState(false);
  const [saving, setSaving] = useState(false);
  const [testOpen, setTestOpen] = useState(false);

  const visibleMaterials = useMemo(() => MATERIALS.filter((material) => material.category === category && material.name.toLocaleLowerCase('tr').includes(search.toLocaleLowerCase('tr'))), [category, search]);
  const cells = Array.from({ length: layout.width * layout.height }, (_, index) => ({ x: index % layout.width, y: Math.floor(index / layout.width) }));
  const cellKey = (cell: { x: number; y: number }) => `${cell.x}:${cell.y}`;
  const walls = new Set(layout.walls.map(cellKey));
  const trapMap = new Map(layout.traps.map((cell) => [cellKey(cell), cell.type]));

  const place = (cell: { x: number; y: number }) => {
    const key = cellKey(cell);
    if (selected.category === 'walls') {
      setLayout((current) => ({ ...current, walls: current.walls.some((item) => cellKey(item) === key) ? current.walls.filter((item) => cellKey(item) !== key) : [...current.walls, cell] }));
    } else if (selected.category === 'traps') {
      setLayout((current) => ({ ...current, traps: current.traps.some((item) => cellKey(item) === key) ? current.traps.filter((item) => cellKey(item) !== key) : [...current.traps, { ...cell, type: selected.id.endsWith('2') ? 'saw' : selected.id.endsWith('3') ? 'fire' : 'spike' }] }));
    } else if (selected.category === 'items') {
      setLayout((current) => ({ ...current, key: cell }));
    } else if (selected.category === 'exits') {
      setLayout((current) => ({ ...current, exit: cell }));
    } else {
      setDecorations((current) => ({ ...current, [key]: selected.icon }));
    }
    setTested(false);
  };

  const clear = () => { setLayout((current) => ({ ...current, walls: [], traps: [] })); setDecorations({}); setTested(false); };
  const test = () => {
    const error = validLayout(layout);
    if (error) { onToast(error, 'danger'); return; }
    setTestOpen(true);
  };
  const save = async () => {
    const error = validLayout(layout);
    if (error) { onToast(error, 'danger'); return; }
    setSaving(true);
    if (isSupabaseConfigured) {
      const result = await saveRoom(roomId, title, description, layout);
      if (result.error) onToast(result.error, 'danger');
      else { setRoomId(result.id); onToast('Taslak kaydedildi.', 'success'); onSaved?.(); }
    } else {
      onToast('Kayıt bağlantısı hazır değil.', 'danger');
    }
    setSaving(false);
  };
  const publish = async () => {
    if (!tested) { onToast('Yayınlamadan önce odayı sunucu doğrulamalı testten geçir.', 'info'); return; }
    if (!roomId) { onToast('Önce taslağı kaydet.', 'info'); return; }
    const error = await publishRoom(roomId);
    if (error) onToast(error, 'danger'); else onToast('Oda yayınlandı!', 'success');
  };

  const draftRoom: Room = { id: roomId || 'draft-room', title, description, owner: profile.username, ownerCountry: profile.countryCode, likes: 0, attempts: 0, clears: 0, difficulty: layout.traps.length > 5 ? 'Zor' : 'Orta', duration: '30 sn', accent: '#9a6cff', gradient: 'linear-gradient(135deg,#2a1468,#11162e)', layout };

  return <div className="designer-page"><div className="page-toolbar"><div><span className="eyebrow">ATÖLYE / 01</span><h1>Oda Tasarımcısı</h1><p>Tek elle yerleştir, test et, yayınla.</p></div><div className="designer-toolbar-actions"><Tag tone={tested ? 'green' : 'muted'}>{tested ? '✓ Test edildi' : 'Taslak'}</Tag><NeonButton variant="secondary" icon={<Save size={16} />} onClick={() => void save()} disabled={saving}>{saving ? 'Kaydediliyor...' : 'Taslağı kaydet'}</NeonButton><NeonButton icon={<Check size={16} />} onClick={() => void publish()}>Yayınla</NeonButton></div></div>
    <div className="designer-layout"><section className="designer-canvas-panel glass-panel"><div className="canvas-topbar"><div className="canvas-title"><Grid3X3 size={18} /><div><strong>{title}</strong><small>{layout.width}×{layout.height} • {layout.traps.length} tuzak</small></div></div><div className="canvas-actions"><button onClick={clear}><Trash2 size={15} /> Temizle</button><button onClick={() => setLayout(JSON.parse(JSON.stringify(DEFAULT_LAYOUT)) as RoomLayout)}><RotateCcw size={15} /> Sıfırla</button></div></div><div className="designer-grid-wrap"><div className="designer-grid" style={{ gridTemplateColumns: `repeat(${layout.width},1fr)` }}>{cells.map((cell) => { const key = cellKey(cell); const isWall = walls.has(key); const trap = trapMap.get(key); const isKey = key === cellKey(layout.key); const isExit = key === cellKey(layout.exit); const isStart = key === cellKey(layout.start); return <button key={key} className={`designer-cell ${isWall ? 'designer-wall' : ''} ${trap ? `designer-trap designer-${trap}` : ''} ${isKey ? 'designer-key' : ''} ${isExit ? 'designer-exit' : ''} ${isStart ? 'designer-start' : ''}`} onClick={() => place(cell)}>{isWall ? '▦' : trap ? (trap === 'fire' ? '✹' : trap === 'saw' ? '◈' : '▲') : isKey ? '⚿' : isExit ? '⎋' : isStart ? '•' : decorations[key] || ''}</button>; })}</div><div className="canvas-legend"><span><i className="legend-dot legend-key" /> Anahtar</span><span><i className="legend-dot legend-exit" /> Çıkış</span><span><i className="legend-dot legend-trap" /> Tuzak</span><span><i className="legend-dot legend-start" /> Başlangıç</span></div></div><div className="designer-test-bar"><div><WandSparkles size={20} /><div><strong>Odanı kendin tamamla</strong><small>Yayınlamak için testte anahtarı alıp çıkışa ulaşman gerekir.</small></div></div><NeonButton variant="gold" icon={<Play size={16} fill="currentColor" />} onClick={test}>Test Et</NeonButton></div></section>
      <aside className="designer-sidebar glass-panel"><div className="designer-field"><label>Oda adı</label><input value={title} onChange={(event) => { setTitle(event.target.value); setTested(false); }} maxLength={60} /></div><div className="designer-field"><label>Kısa açıklama</label><textarea value={description} onChange={(event) => setDescription(event.target.value)} maxLength={280} rows={2} /></div><div className="material-header"><div><span className="eyebrow">KÜTÜPHANE</span><h3>Malzemeler <strong>120+</strong></h3></div><span className="material-owner-unlock"><Sparkles size={13} /> Owner açık</span></div><div className="material-tabs">{categories.map((item) => <button key={item.key} className={category === item.key ? 'active' : ''} onClick={() => setCategory(item.key)}><span>{item.icon}</span>{item.label}</button>)}</div><div className="material-search"><Search size={15} /><input placeholder="Malzeme ara..." value={search} onChange={(event) => setSearch(event.target.value)} /></div><div className="material-grid">{visibleMaterials.map((material) => <button key={material.id} className={`material-card ${selected.id === material.id ? 'selected' : ''} material-${material.rarity}`} onClick={() => setSelected(material)}><span className="material-icon">{material.icon}</span><small>{material.name}</small>{material.unlock !== 'Ücretsiz' && profile.globalRole !== 'owner' && profile.tier !== 'champion' && <span className="material-lock"><LockKeyhole size={10} /></span>}</button>)}</div><div className="material-selection"><span className="selection-preview">{selected.icon}</span><div><strong>{selected.name}</strong><small>{selected.rarity} • {selected.unlock}</small></div><button onClick={() => setSelected(MATERIALS[0])}><Eraser size={16} /></button></div></aside>
    </div>
    {testOpen && <PlayModal room={draftRoom} mode="owner_test" onClose={() => setTestOpen(false)} onToast={onToast} onFinished={(success) => { if (success) { setTested(true); setTestOpen(false); onToast('Sunucu testi başarılı. Artık yayınlayabilirsin.', 'success'); } }} />}
  </div>;
}
