import { Camera, ImageUp } from 'lucide-react';
import { useEffect, useEffectEvent, useRef, useState, type ChangeEvent, type MouseEvent } from 'react';
import { Combobox } from '../../../components/ui/Combobox.tsx';
import { useI18n } from '../../../i18n/index.ts';
import { WEAPONS } from '../data/weapons.ts';
import { withWeaponName } from '../ocr/cleanOcr.ts';
import { readImage, type ImageSource } from '../ocr/readImage.ts';
import { logRead } from '../ocr/readLog.ts';
import { interpret, type Interpretation } from '../utils/interpret.ts';
import { matchVeiled } from '../utils/veiled.ts';
import type { RivenSession, Session } from './RivensPage.tsx';

interface Props {
  session: Session | null;
  onOpen: (session: Session) => void;
  /** Versão da tela inicial, com foco automático. */
  large?: boolean;
}

/** Sair do campo fecha o aviso e move o botão no meio do toque, que se perderia. */
const keepFocus = (e: MouseEvent) => e.preventDefault();

/** O print aberto por último. O navegador só solta a imagem quando o endereço é revogado. */
let printUrl: string | undefined;

/** Campo único: nome da arma, texto ou print do Riven. Colar em qualquer ponto da tela também funciona. */
export function RivenInput({ session, onOpen, large }: Props) {
  const { t } = useI18n();
  const [text, setText] = useState(session?.text ?? '');
  const [notice, setNotice] = useState<string | null>(null);
  const weapon = session?.weapon ?? null;

  const [step, setStep] = useState<'loading' | 'reading' | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const cameraRef = useRef<HTMLInputElement>(null);
  /** Muda a cada leitura ou Riven aberto: resultado de print antigo é descartado. */
  const turn = useRef(0);
  useEffect(() => () => { turn.current++; }, []);

  const open = (found: Interpretation, source: string, print?: RivenSession['print']) => {
    turn.current++;
    setStep(null);
    // O texto lido fica no campo: sem isso, colar o mesmo Riven parece não fazer nada.
    const kept = found.reading ? source : '';
    setText(kept);
    onOpen({ id: Date.now(), weapon: found.weapon, draft: found.reading?.draft ?? [], reading: found.reading, text: kept, print });
  };

  const openVeiled = () => {
    turn.current++;
    setStep(null);
    setText(t.veiled.name);
    onOpen({ id: Date.now(), weapon: null, text: t.veiled.name });
  };

  const openImage = async (file: Blob, from: ImageSource) => {
    const mine = ++turn.current;
    setNotice(null);
    setStep('loading');
    const readId = crypto.randomUUID();
    // O tempo do download fica de fora: conta só a leitura.
    let startedAt = performance.now();
    const elapsed = () => Math.round(performance.now() - startedAt);
    try {
      const read = await readImage(file, from, (next) => {
        if (next === 'reading') startedAt = performance.now();
        if (turn.current === mine) setStep(next);
      });
      if (turn.current !== mine) return;
      const found = interpret(read, WEAPONS, weapon)[0];
      if (found?.reading?.draft.length) {
        logRead(readId, elapsed(), { text: read, reading: found.reading });
        if (printUrl) URL.revokeObjectURL(printUrl);
        printUrl = URL.createObjectURL(file);
        // Arma suposta: o texto lido fica como veio, para a pessoa ver o que não bateu.
        open(found, found.reading.weaponAssumed ? read.replace(/\s+/g, ' ') : withWeaponName(read, found.weapon.name), { url: printUrl, readId });
        return;
      }
      logRead(readId, elapsed(), 'empty');
      setNotice(from === 'camera' ? t.input.photoEmpty : t.input.imageEmpty);
    } catch (e) {
      console.error('Leitura do print', e);
      if (turn.current !== mine) return;
      logRead(readId, elapsed(), 'failed');
      setNotice(t.input.imageFailed);
    }
    setStep(null);
  };

  const onPaste = useEffectEvent((e: ClipboardEvent) => {
    const pasted = e.clipboardData?.getData('text/plain') ?? '';
    const image = [...(e.clipboardData?.files ?? [])].find((f) => f.type.startsWith('image/'));
    if (!pasted && image) {
      e.preventDefault();
      void openImage(image, 'file');
      return;
    }
    // Número ou nome sozinho é colagem comum num campo.
    if (!/\d/.test(pasted) || !/\p{L}{2}/u.test(pasted)) return;
    e.preventDefault();
    const found = interpret(pasted, WEAPONS, weapon)[0];
    const source = pasted.replace(/\s+/g, ' ').trim();
    setNotice(found ? null : t.input.empty);
    if (found) open(found, source);
    else setText(source);
  });
  useEffect(() => {
    const listener = (e: ClipboardEvent) => onPaste(e);
    document.addEventListener('paste', listener);
    return () => document.removeEventListener('paste', listener);
  }, []);

  const veiledMatch = matchVeiled(text);
  // "Kitgun velado" não é nome errado de arma: só o velado aparece.
  const rivens = veiledMatch === 'exact' ? [] : interpret(text, WEAPONS, weapon).map((found) => ({
    key: found.weapon.slug,
    label: found.weapon.name,
    detail: found.reading ? t.input.stats(found.reading.draft.length) : undefined,
    select: () => open(found, text),
  }));
  const items = veiledMatch ? [...rivens, { key: 'veiled', label: t.veiled.name, detail: t.veiled.detail, select: openVeiled }] : rivens;

  const onFile = (from: ImageSource) => (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    // Limpa para a mesma imagem poder ser escolhida de novo.
    e.target.value = '';
    if (file) void openImage(file, from);
  };

  /** A câmera só aparece em tela de toque: no computador, o navegador ignora o pedido e abre a escolha de arquivo. */
  const sources = [
    { label: t.input.camera, icon: Camera, pick: () => cameraRef.current?.click(), show: 'hidden pointer-coarse:flex' },
    { label: t.input.pick, icon: ImageUp, pick: () => fileRef.current?.click(), show: 'flex' },
  ];

  return (
    <div className="w-full max-w-xl min-w-0">
      <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={onFile('file')} />
      <input ref={cameraRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={onFile('camera')} />
      <Combobox
        label={t.input.label}
        emptyText={t.input.empty}
        notice={notice}
        onDismiss={() => setNotice(null)}
        value={text}
        onChange={(value) => {
          // Quem volta a digitar desistiu do print.
          turn.current++;
          setStep(null);
          setText(value);
          setNotice(null);
        }}
        items={items}
        onSelect={(item) => item.select()}
        progress={step && t.input.steps[step]}
        action={!large && sources.map(({ label, icon: Icon, pick, show }) => (
          <button key={label} type="button" onMouseDown={keepFocus} onClick={pick} disabled={step !== null} aria-label={label} title={label} className={`${show} size-11 items-center justify-center rounded-md text-ink-soft hover:text-ink disabled:opacity-45`}>
            <Icon size={18} aria-hidden />
          </button>
        ))}
        large={large}
        autoFocus={large}
      />
      {large && (
        <div className="mt-3 flex flex-wrap gap-2">
          {sources.map(({ label, icon: Icon, pick, show }) => (
            <button key={label} type="button" onMouseDown={keepFocus} onClick={pick} disabled={step !== null} className={`${show} min-h-11 items-center gap-2 rounded-md border border-line px-4 font-medium hover:bg-veil disabled:opacity-45`}>
              <Icon size={18} aria-hidden />
              {label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
