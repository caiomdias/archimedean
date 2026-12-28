import { Info } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';

const GAP = 8;

/** Ícone "i" que explica o texto ao lado. Abre com mouse, foco ou toque; fecha com Esc, rolagem ou toque fora. */
export function InfoTip({ label, text }: { label: string; text: string }) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const tipRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const button = buttonRef.current;
    const tip = tipRef.current;
    if (!open || !button || !tip) return;
    // Popover fica acima de tudo: dentro da carta, o recorte dos cantos cortaria o balão.
    tip.showPopover();
    const anchor = button.getBoundingClientRect();
    const { width, height } = tip.getBoundingClientRect();
    const centered = anchor.left + anchor.width / 2 - width / 2;
    tip.style.left = `${Math.max(GAP, Math.min(centered, document.documentElement.clientWidth - width - GAP))}px`;
    const fitsBelow = anchor.bottom + height + GAP <= window.innerHeight;
    tip.style.top = `${fitsBelow ? anchor.bottom : anchor.top - height}px`;

    const close = () => setOpen(false);
    const onPointer = (e: PointerEvent) => { if (!button.contains(e.target as Node)) close(); };
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') close(); };
    document.addEventListener('pointerdown', onPointer);
    document.addEventListener('keydown', onKey);
    window.addEventListener('scroll', close, { passive: true });
    window.addEventListener('resize', close);
    return () => {
      tip.hidePopover();
      document.removeEventListener('pointerdown', onPointer);
      document.removeEventListener('keydown', onKey);
      window.removeEventListener('scroll', close);
      window.removeEventListener('resize', close);
    };
  }, [open]);

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        aria-label={label}
        aria-describedby={id}
        onMouseEnter={() => setOpen(true)}
        onMouseLeave={() => setOpen(false)}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onClick={() => setOpen(true)}
        className="flex size-11 shrink-0 items-center justify-center rounded-md hover:text-ink"
      >
        <Info size={18} aria-hidden />
      </button>
      <span ref={tipRef} id={id} role="tooltip" popover="manual" className="fixed inset-auto m-0 max-w-[min(20rem,calc(100vw-1rem))] rounded-md border border-line bg-veil-high px-3 py-2 text-sm text-ink shadow-xl shadow-black/30">
        {text}
      </span>
    </>
  );
}
