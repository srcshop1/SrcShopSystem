import { useState } from 'react';
import type { FormEvent } from 'react';
import { ArrowLeft, Check, Eye, EyeOff, Globe2, LockKeyhole, Mail, ShieldCheck, UserRound, X } from 'lucide-react';
import { COUNTRIES } from '../data';
import logoUrl from '../assets/traproom-logo.png';
import { fetchProfile } from '../lib/api';
import { isSupabaseConfigured, sendPasswordReset, signIn, signUp } from '../lib/supabase';
import type { Language, Profile } from '../types';
import { CountryBadge, NeonButton } from './ui';

export function AuthModal({ initialMode = 'login', language = 'tr', onClose, onSuccess, onToast }: { initialMode?: 'login' | 'register'; language?: Language; onClose: () => void; onSuccess: (profile: Profile) => void; onToast: (text: string, tone?: 'success' | 'info' | 'danger') => void }) {
  const [mode, setMode] = useState<'login' | 'register' | 'reset'>(initialMode);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [username, setUsername] = useState('');
  const [country, setCountry] = useState('TR');
  const [selectedLanguage, setSelectedLanguage] = useState<Language>(language);
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [complete, setComplete] = useState('');

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(''); setComplete('');
    if (!isSupabaseConfigured) {
      setError('Supabase bağlantısı henüz yapılandırılmadı. Önce migration ve Auth ayarlarını tamamla.');
      return;
    }
    setBusy(true);
    try {
      if (mode === 'reset') {
        const resetError = await sendPasswordReset(email);
        if (resetError) setError(resetError);
        else setComplete('Şifre sıfırlama bağlantısı e-posta adresine gönderildi.');
        return;
      }
      if (mode === 'register') {
        if (username.trim().length < 3) throw new Error('Kullanıcı adı en az 3 karakter olmalı.');
        const result = await signUp(email, password, username.trim(), country, selectedLanguage);
        if (result.error) throw new Error(result.error);
        if (result.user && result.session) {
          const profile = await fetchProfile(result.user.id);
          if (profile) onSuccess(profile);
          else throw new Error('Profil oluşturuldu ancak okunamadı. Migration çalıştırıldı mı?');
        } else {
          setComplete('Kayıt tamamlandı. E-posta adresini doğruladıktan sonra giriş yapabilirsin.');
        }
      } else {
        const result = await signIn(email, password);
        if (result.error || !result.user) throw new Error(result.error || 'Giriş yapılamadı.');
        const profile = await fetchProfile(result.user.id);
        if (!profile) throw new Error('Profil bulunamadı. Supabase migration dosyalarını uygulamalısın.');
        onSuccess(profile);
      }
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : 'Beklenmeyen bir hata oluştu.');
    } finally { setBusy(false); }
  };

  return <div className="modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}><section className="auth-modal glass-panel">
    <button className="modal-close" onClick={onClose} aria-label="Kapat"><X size={19} /></button>
    <div className="auth-logo"><img src={logoUrl} alt="TrapRoom" /></div>
    {mode !== 'reset' ? <><div className="auth-tabs"><button className={mode === 'login' ? 'active' : ''} onClick={() => setMode('login')}>Giriş Yap</button><button className={mode === 'register' ? 'active' : ''} onClick={() => setMode('register')}>Kayıt Ol</button></div><div className="auth-copy"><span className="eyebrow">{mode === 'login' ? 'KAÇIŞ EKİBİNE DÖN' : 'EKİBE KATIL'}</span><h2>{mode === 'login' ? 'Odan seni bekliyor.' : 'Kendi efsaneni kur.'}</h2><p>{mode === 'login' ? 'İlerlemeni, odalarını ve puanlarını hesabında sakla.' : 'Ülkeni seç, odanı tasarla ve dünya sıralamasına gir.'}</p></div></> : <div className="auth-copy"><button className="back-link" onClick={() => setMode('login')}><ArrowLeft size={15} /> Girişe dön</button><span className="eyebrow">HESABI KURTAR</span><h2>Yeni şifre bağlantısı</h2><p>Bağlantıyı e-posta adresine gönderelim.</p></div>}
    <form onSubmit={submit} className="auth-form">
      {mode === 'register' && <label><span>Kullanıcı adı</span><div className="input-wrap"><UserRound size={17} /><input value={username} onChange={(event) => setUsername(event.target.value)} placeholder="ör. trapustası" autoComplete="username" required minLength={3} maxLength={24} /></div><small>3–24 karakter, harf, rakam ve alt çizgi.</small></label>}
      <label><span>E-posta</span><div className="input-wrap"><Mail size={17} /><input type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="sen@ornek.com" autoComplete="email" required /></div></label>
      {mode !== 'reset' && <label><span>Şifre</span><div className="input-wrap"><LockKeyhole size={17} /><input type={showPassword ? 'text' : 'password'} value={password} onChange={(event) => setPassword(event.target.value)} placeholder="En az 8 karakter" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} required minLength={8} /><button type="button" className="input-action" onClick={() => setShowPassword(!showPassword)}>{showPassword ? <EyeOff size={16} /> : <Eye size={16} />}</button></div></label>}
      {mode === 'register' && <><label><span>Ülke</span><div className="input-wrap select-wrap"><Globe2 size={17} /><select value={country} onChange={(event) => setCountry(event.target.value)}>{COUNTRIES.map((item) => <option value={item.code} key={item.code}>{item.flag} {item.name}</option>)}</select></div></label><div className="auth-language-row"><span>Dil</span><div className="language-mini-list">{[['tr', '🇹🇷', 'Türkçe'], ['en', '🇺🇸', 'English'], ['de', '🇩🇪', 'Deutsch']].map(([value, flag, label]) => <button type="button" key={value} className={selectedLanguage === value ? 'active' : ''} onClick={() => setSelectedLanguage(value as Language)}>{flag} {label}</button>)}</div></div></>}
      {error && <div className="form-alert alert-danger">{error}</div>}
      {complete && <div className="form-alert alert-success"><Check size={17} />{complete}</div>}
      <NeonButton type="submit" className="auth-submit" disabled={busy} icon={busy ? <span className="spinner" /> : mode === 'register' ? <ShieldCheck size={17} /> : <LockKeyhole size={17} />}>{busy ? 'İşleniyor...' : mode === 'login' ? 'Güvenli giriş' : mode === 'register' ? 'Hesap oluştur' : 'Bağlantı gönder'}</NeonButton>
    </form>
    {mode === 'login' && <button className="forgot-button" onClick={() => setMode('reset')}>Şifremi unuttum</button>}
    <div className="auth-note"><ShieldCheck size={14} /> Şifreler Supabase Auth tarafından korunur. <CountryBadge code={country} /></div>
  </section></div>;
}
