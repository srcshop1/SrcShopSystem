import { useEffect, useMemo, useState } from 'react';
import type { CSSProperties } from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Check, Clock3, KeyRound, Pause, RotateCcw, Skull, X } from 'lucide-react';
import { finishGameSession, startGameSession } from '../lib/api';
import { isSupabaseConfigured } from '../lib/supabase';
import type { Cell, Room, RoomLayout } from '../types';
import { NeonButton } from './ui';

function cellKey(cell: Cell) { return `${cell.x}:${cell.y}`; }

export function PlayModal({ room, mode = 'play', onClose, onToast, onFinished }: { room: Room; mode?: 'play' | 'owner_test'; onClose: () => void; onToast: (text: string, tone?: 'success' | 'info' | 'danger') => void; onFinished?: (success: boolean) => void }) {
  const [layout, setLayout] = useState<RoomLayout>(room.layout);
  const [position, setPosition] = useState<Cell>(room.layout.start);
  const [hasKey, setHasKey] = useState(false);
  const [moves, setMoves] = useState<string[]>([]);
  const [sessionId, setSessionId] = useState<string>();
  const [state, setState] = useState<'loading' | 'playing' | 'paused' | 'won' | 'lost' | 'error'>('loading');
  const [seconds, setSeconds] = useState(0);
  const [error, setError] = useState('');

  useEffect(() => {
    let ignore = false;
    const start = async () => {
      if (isSupabaseConfigured) {
        const result = await startGameSession(room.id, mode);
        if (ignore) return;
        if (result.error || !result.sessionId || !result.layout) {
          setError(result.error || 'Oyun oturumu başlatılamadı.'); setState('error'); return;
        }
        setSessionId(result.sessionId); setLayout(result.layout); setPosition(result.layout.start); setState('playing');
      } else {
        setState('playing');
      }
    };
    start();
    return () => { ignore = true; };
  }, [mode, room.id]);

  useEffect(() => {
    if (state !== 'playing') return undefined;
    const timer = window.setInterval(() => setSeconds((value) => value + 1), 1000);
    return () => window.clearInterval(timer);
  }, [state]);

  useEffect(() => {
    const keyboard = (event: KeyboardEvent) => {
      if (state !== 'playing') return;
      const map: Record<string, string> = { ArrowUp: 'up', w: 'up', ArrowDown: 'down', s: 'down', ArrowLeft: 'left', a: 'left', ArrowRight: 'right', d: 'right' };
      const move = map[event.key];
      if (move) { event.preventDefault(); void movePlayer(move); }
    };
    window.addEventListener('keydown', keyboard);
    return () => window.removeEventListener('keydown', keyboard);
  }, [state, position, hasKey, moves, layout]);

  const walls = useMemo(() => new Set(layout.walls.map(cellKey)), [layout.walls]);
  const traps = useMemo(() => new Set(layout.traps.map(cellKey)), [layout.traps]);
  const trapMap = useMemo(() => new Map(layout.traps.map((cell) => [cellKey(cell), cell.type])), [layout.traps]);

  const endSession = async (success: boolean, nextMoves: string[]) => {
    if (sessionId) {
      const result = await finishGameSession(sessionId, nextMoves);
      if (result.error && isSupabaseConfigured) onToast(result.error, 'danger');
      if (result.escaped !== undefined) success = result.escaped;
    }
    onFinished?.(success);
  };

  const movePlayer = async (direction: string) => {
    if (state !== 'playing') return;
    const delta: Record<string, Cell> = { up: { x: 0, y: -1 }, down: { x: 0, y: 1 }, left: { x: -1, y: 0 }, right: { x: 1, y: 0 } };
    const nextMoves = [...moves, direction];
    const next = { x: position.x + delta[direction].x, y: position.y + delta[direction].y };
    const inside = next.x >= 0 && next.x < layout.width && next.y >= 0 && next.y < layout.height;
    const nextPosition = inside && !walls.has(cellKey(next)) ? next : position;
    setMoves(nextMoves); setPosition(nextPosition);
    const nextKey = cellKey(nextPosition);
    const gotKey = hasKey || nextKey === cellKey(layout.key);
    if (gotKey) setHasKey(true);
    if (traps.has(nextKey)) { setState('lost'); await endSession(false, nextMoves); return; }
    if (gotKey && nextKey === cellKey(layout.exit)) { setState('won'); await endSession(true, nextMoves); }
  };

  const reset = () => { setPosition(layout.start); setHasKey(false); setMoves([]); setSeconds(0); setState('playing'); };
  const cells = Array.from({ length: layout.width * layout.height }, (_, index) => ({ x: index % layout.width, y: Math.floor(index / layout.width) }));

  return <div className="modal-backdrop game-backdrop"><section className="game-modal glass-panel" style={{ '--game-accent': room.accent } as CSSProperties}>
    <header className="game-header"><div><span className="eyebrow">{mode === 'owner_test' ? 'TASLAK TESTİ' : 'ODA OYUNU'}</span><h2>{room.title}</h2></div><div className="game-header-actions"><span className="game-timer"><Clock3 size={15} /> 00:{String(seconds).padStart(2, '0')}</span><button className="icon-button" onClick={onClose}><X size={18} /></button></div></header>
    {state === 'loading' && <div className="game-loading"><span className="spinner spinner-large" /><p>Oyun oturumu hazırlanıyor...</p></div>}
    {state === 'error' && <div className="game-result result-error"><Skull size={38} /><h3>Oyun başlatılamadı</h3><p>{error}</p><NeonButton variant="secondary" onClick={onClose}>Kapat</NeonButton></div>}
    {(state === 'playing' || state === 'paused' || state === 'won' || state === 'lost') && <>
      <div className="game-goal"><span><KeyRound size={16} /> {hasKey ? 'Anahtar sende' : 'Anahtarı bul'}</span><span className={hasKey ? 'goal-active' : ''}>⎋ Çıkışa ulaş</span><button onClick={() => setState(state === 'paused' ? 'playing' : 'paused')}><Pause size={14} /> {state === 'paused' ? 'Devam' : 'Durdur'}</button></div>
      <div className="game-board-wrap"><div className="game-board" style={{ gridTemplateColumns: `repeat(${layout.width}, 1fr)` }}>{cells.map((cell) => { const key = cellKey(cell); const wall = walls.has(key); const trap = trapMap.get(key); const isPlayer = cell.x === position.x && cell.y === position.y; const isKey = key === cellKey(layout.key); const isExit = key === cellKey(layout.exit); return <div className={`game-cell ${wall ? 'game-wall' : ''} ${trap ? `game-${trap}` : ''} ${isKey ? 'game-key' : ''} ${isExit ? 'game-exit' : ''} ${isPlayer ? 'game-player' : ''}`} key={key}>{wall ? '' : isPlayer ? '●' : trap ? (trap === 'spike' ? '▲' : trap === 'saw' ? '◈' : '✹') : isKey && !hasKey ? '⚿' : isExit ? '⎋' : ''}</div>; })}</div></div>
      {state === 'playing' && <div className="dpad"><button onClick={() => void movePlayer('up')}><ArrowUp size={19} /></button><div><button onClick={() => void movePlayer('left')}><ArrowLeft size={19} /></button><button onClick={() => void movePlayer('down')}><ArrowDown size={19} /></button><button onClick={() => void movePlayer('right')}><ArrowRight size={19} /></button></div></div>}
      {state === 'paused' && <div className="game-overlay"><Pause size={34} /><h3>Oyun duraklatıldı</h3><NeonButton onClick={() => setState('playing')}>Devam et</NeonButton></div>}
      {state === 'won' && <div className="game-result result-success"><span className="result-icon"><Check size={28} /></span><span className="eyebrow">KAÇIŞ ONAYLANDI</span><h3>{mode === 'owner_test' ? 'Odan yayınlamaya hazır!' : 'Tuzaktan kurtuldun!'}</h3><p>{mode === 'owner_test' ? 'Sunucu, mevcut taslağın testini tamamladı.' : `${seconds} saniyede çıkışı buldun.`}</p><div className="result-actions"><NeonButton variant="secondary" onClick={reset} icon={<RotateCcw size={16} />}>Tekrar</NeonButton><NeonButton onClick={onClose}>Harika</NeonButton></div></div>}
      {state === 'lost' && <div className="game-result result-danger"><span className="result-icon"><Skull size={28} /></span><span className="eyebrow">TUZAĞA YAKALANDIN</span><h3>Bir sonraki hamleyi hesapla.</h3><p>Oda seni bekliyor. Şansını bir kez daha dene.</p><div className="result-actions"><NeonButton variant="secondary" onClick={reset} icon={<RotateCcw size={16} />}>Tekrar dene</NeonButton><NeonButton variant="ghost" onClick={onClose}>Çık</NeonButton></div></div>}
    </>}
  </section></div>;
}
