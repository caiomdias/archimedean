import { PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import { useI18n } from '../i18n/index.ts';
import { MODULES, type AppModule } from './modules.ts';

interface Props {
  active: AppModule['id'];
  onSelect: (id: AppModule['id']) => void;
  collapsed: boolean;
  onToggle: () => void;
}

/** Barra lateral no desktop; barra inferior no celular. */
export function Sidebar({ active, onSelect, collapsed, onToggle }: Props) {
  const { t } = useI18n();
  const Toggle = collapsed ? PanelLeftOpen : PanelLeftClose;
  const label = collapsed ? 'md:sr-only' : '';
  return (
    <nav
      aria-label={t.nav.main}
      className={`fixed inset-x-0 bottom-0 z-20 flex bg-veil md:sticky md:top-0 md:h-dvh md:flex-col md:gap-1 md:p-3 ${collapsed ? 'md:w-17' : 'md:w-52'}`}
    >
      {MODULES.map(({ id, icon: Icon, ready }) => (
        <button
          key={id}
          type="button"
          disabled={!ready}
          aria-current={id === active ? 'page' : undefined}
          title={ready ? t.nav[id] : `${t.nav[id]}: ${t.nav.soon}`}
          onClick={() => onSelect(id)}
          className="flex min-h-14 min-w-0 flex-1 flex-col items-center justify-center gap-0.5 px-1 text-xs text-ink-soft enabled:hover:text-ink aria-[current=page]:font-semibold aria-[current=page]:text-riven md:min-h-11 md:flex-none md:flex-row md:justify-start md:gap-3 md:rounded-md md:px-3 md:text-base md:aria-[current=page]:bg-veil-high"
        >
          <Icon size={20} className="shrink-0" aria-hidden />
          <span className={`flex min-w-0 max-w-full flex-col md:items-start ${label}`}>
            <span className="max-w-full truncate">{t.nav[id]}</span>
            {!ready && <span className="hidden text-xs md:block">{t.nav.soon}</span>}
          </span>
        </button>
      ))}
      <button
        type="button"
        onClick={onToggle}
        aria-label={collapsed ? t.nav.expand : t.nav.collapse}
        className="mt-auto hidden min-h-11 items-center rounded-md px-3 text-ink-soft hover:text-ink md:flex"
      >
        <Toggle size={20} aria-hidden />
      </button>
    </nav>
  );
}
