import { Languages, Moon, Sun } from 'lucide-react';
import { useEffect, useState } from 'react';
import { RivenInput } from '../features/rivens/components/RivenInput.tsx';
import { RivensPage, type Session } from '../features/rivens/components/RivensPage.tsx';
import { WEAPONS } from '../features/rivens/data/weapons.ts';
import { readRivenHash } from '../features/rivens/utils/link.ts';
import { LangContext, type Lang } from '../i18n/index.ts';
import { MESSAGES } from '../i18n/messages.ts';
import type { AppModule } from './modules.ts';
import { Footer } from './Footer.tsx';
import { HAS_BOTTOM_BAR, Sidebar } from './Sidebar.tsx';
import { useStoredState } from './useStoredState.ts';

const ICON_BUTTON = 'flex h-11 min-w-11 shrink-0 items-center justify-center gap-1.5 rounded-md px-2 text-ink-soft hover:text-ink';

/** Riven que veio num link. */
function linkedSession(): Session | null {
  const linked = readRivenHash(location.hash, WEAPONS);
  return linked && { id: Date.now(), ...linked, reading: null, text: '' };
}

export function App() {
  const [lang, setLang] = useStoredState<Lang>('lang', 'pt', ['pt', 'en']);
  const [theme, setTheme] = useStoredState<'dark' | 'light'>('theme', 'dark', ['dark', 'light']);
  const [collapsed, setCollapsed] = useStoredState<boolean>('sidebar', false, [true, false]);
  const [module, setModule] = useState<AppModule['id']>('rivens');
  const [session, setSession] = useState<Session | null>(linkedSession);
  const t = MESSAGES[lang];

  useEffect(() => { document.documentElement.dataset.theme = theme; }, [theme]);
  useEffect(() => { document.documentElement.lang = t.locale; }, [t]);

  // Colar outro link na mesma aba só muda o fim do endereço, sem recarregar a página.
  useEffect(() => {
    const onHashChange = () => {
      const linked = linkedSession();
      if (linked) { setModule('rivens'); setSession(linked); }
    };
    addEventListener('hashchange', onHashChange);
    return () => removeEventListener('hashchange', onHashChange);
  }, []);
  // Riven velado não tem link: sem isso, o endereço ficaria com o Riven anterior.
  useEffect(() => {
    if (session?.weapon === null) history.replaceState(null, '', location.pathname + location.search);
  }, [session]);

  return (
    <LangContext value={lang}>
      <div className="min-h-dvh md:flex">
        <Sidebar active={module} onSelect={setModule} collapsed={collapsed} onToggle={() => setCollapsed(!collapsed)} />
        <div className={`flex min-h-dvh min-w-0 flex-1 flex-col md:pb-0 ${HAS_BOTTOM_BAR ? 'pb-20' : ''}`}>
          <header className="sticky top-0 z-10 flex items-center gap-2 bg-void px-4 py-3 md:px-8">
            {/* Na tela inicial, o campo fica no centro e o nome ocupa o lugar dele. */}
            {session ? (
              <RivenInput session={session} onOpen={(s) => { setModule('rivens'); setSession(s); }} />
            ) : (
              <p className="leading-tight">
                <span className="block text-lg font-bold text-riven">Archimedean</span>
                <span className="block text-sm text-ink-soft">{t.tagline}</span>
              </p>
            )}
            <button type="button" className={`${ICON_BUTTON} ml-auto`} aria-label={t.topbar.language} title={t.topbar.language} onClick={() => setLang(lang === 'pt' ? 'en' : 'pt')}>
              <Languages size={18} aria-hidden />
              {lang.toUpperCase()}
            </button>
            <button
              type="button"
              className={ICON_BUTTON}
              aria-label={theme === 'dark' ? t.topbar.toLight : t.topbar.toDark}
              title={theme === 'dark' ? t.topbar.toLight : t.topbar.toDark}
              onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
            >
              {theme === 'dark' ? <Sun size={18} aria-hidden /> : <Moon size={18} aria-hidden />}
            </button>
          </header>
          <main className="px-4 pt-2 pb-8 md:px-8">
            {module === 'rivens' && <RivensPage session={session} onOpen={setSession} />}
          </main>
          <Footer />
        </div>
      </div>
    </LangContext>
  );
}
