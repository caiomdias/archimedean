import { PanelLeftClose, PanelLeftOpen, type LucideIcon } from 'lucide-react';
import { useI18n } from '../i18n/index.ts';
import { MODULES, type AppModule } from './modules.ts';

interface Props {
  active: AppModule['id'];
  onSelect: (id: AppModule['id']) => void;
  collapsed: boolean;
  onToggle: () => void;
}

/** No celular, a barra inferior só faz sentido com mais de um módulo. */
export const HAS_BOTTOM_BAR = MODULES.length > 1;

/** Barra lateral no desktop; barra inferior no celular. */
export function Sidebar({ active, onSelect, collapsed, onToggle }: Props) {
  const { t } = useI18n();
  return (
    <nav
      aria-label={t.nav.main}
      className={`fixed inset-x-0 bottom-0 z-20 bg-veil md:sticky md:top-0 md:flex md:h-dvh md:shrink-0 md:flex-col md:gap-1 md:p-3 ${HAS_BOTTOM_BAR ? 'flex' : 'hidden'} ${collapsed ? 'md:w-17' : 'md:w-52'}`}
    >
      {MODULES.map(({ id, icon }) => (
        <button
          key={id}
          type="button"
          aria-current={id === active ? 'page' : undefined}
          onClick={() => onSelect(id)}
          className={`${ITEM} flex flex-1 aria-[current=page]:font-semibold aria-[current=page]:text-riven md:flex-none md:aria-[current=page]:bg-veil-high`}
        >
          <ItemContent icon={icon} label={t.nav[id]} collapsed={collapsed} />
        </button>
      ))}
      <button type="button" aria-expanded={!collapsed} onClick={onToggle} className={`${ITEM} mt-auto hidden md:flex`}>
        <ItemContent icon={collapsed ? PanelLeftOpen : PanelLeftClose} label={collapsed ? t.nav.expand : t.nav.collapse} collapsed={collapsed} />
      </button>
    </nav>
  );
}

const ITEM = 'group relative min-h-14 min-w-0 flex-col items-center justify-center gap-0.5 px-1 text-xs text-ink-soft hover:text-ink md:min-h-11 md:flex-row md:justify-start md:gap-3 md:rounded-md md:px-3 md:text-base';

function ItemContent({ icon: Icon, label, collapsed }: { icon: LucideIcon; label: string; collapsed: boolean }) {
  return (
    <>
      <Icon size={20} className="shrink-0" aria-hidden />
      <span className={`max-w-full truncate ${collapsed ? 'md:sr-only' : ''}`}>{label}</span>
      {collapsed && (
        <span
          aria-hidden
          className="pointer-events-none absolute top-1/2 left-full ml-3 hidden -translate-y-1/2 rounded-md border border-line bg-veil-high px-2.5 py-1 text-sm font-medium whitespace-nowrap text-ink md:group-hover:block md:group-focus-visible:block"
        >
          {label}
        </span>
      )}
    </>
  );
}
