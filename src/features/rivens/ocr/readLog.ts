import type { DraftEntry } from '../utils/draft.ts';
import type { ParsedRiven } from '../utils/parseText.ts';

/** Chave de envio do projeto no PostHog. É pública: só grava, não lê. Vazia, nada é enviado e o aviso não aparece. */
const PROJECT_KEY = 'phc_CcK3zBE7VY6sDCuQLJcodfSq8Wzb4ddbYD9dVvPDXjKV';
const CAPTURE_URL = 'https://us.i.posthog.com/i/v0/e/';

const STORAGE_KEY = 'wfc:readLog';
const MAX_TEXT = 500;

export const LOG_AVAILABLE = import.meta.env.PROD && PROJECT_KEY.length > 0;

let enabled = initialChoice();

function initialChoice(): boolean {
  if (!LOG_AVAILABLE) return false;
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved !== null) return saved === 'true';
  } catch { /* navegação privada */ }
  // Quem pede ao navegador para não ser rastreado já começa desligado.
  return !(navigator as { globalPrivacyControl?: boolean }).globalPrivacyControl && navigator.doNotTrack !== '1';
}

export const isLogOn = () => enabled;

export function setLogOn(on: boolean) {
  enabled = on;
  try {
    localStorage.setItem(STORAGE_KEY, String(on));
  } catch { /* vale até recarregar */ }
}

type Properties = Record<string, unknown>;

function send(event: string, readId: string, properties: Properties) {
  if (!LOG_AVAILABLE || !enabled) return;
  // O id é da leitura, não da pessoa: duas leituras do mesmo aparelho não se ligam.
  const body = {
    api_key: PROJECT_KEY,
    event,
    distinct_id: readId,
    // Sem $ip no evento, o PostHog usa o IP de quem enviou.
    properties: { ...properties, read_id: readId, $ip: '0.0.0.0', $process_person_profile: false, $geoip_disable: true },
  };
  // keepalive: a correção costuma sair quando a pessoa fecha a página. Falha no registro não atrapalha o uso.
  fetch(CAPTURE_URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), keepalive: true }).catch(() => {});
}

const values = (draft: DraftEntry[]) => Object.fromEntries(draft.map((e) => [e.slug, e.raw]));

/** Só o que veio de um Riven leva texto. Sem Riven, a imagem pode ser qualquer coisa. */
export function readProperties(text: string, reading: ParsedRiven): Properties {
  return {
    result: 'ok',
    text: text.slice(0, MAX_TEXT),
    weapon: reading.weapon?.slug,
    weapon_assumed: reading.weaponAssumed,
    stats: values(reading.draft),
    guesses: reading.guesses,
    unread: reading.unread,
    doubt: reading.weaponAssumed || reading.guesses.length > 0 || reading.unread.length > 0,
  };
}

export function logRead(readId: string, ms: number, outcome: { text: string; reading: ParsedRiven } | 'empty' | 'failed') {
  send('print_read', readId, { ms, ...(typeof outcome === 'string' ? { result: outcome } : readProperties(outcome.text, outcome.reading)) });
}

/** O que a pessoa mudou em relação ao lido. Carta esvaziada ou valor ainda em branco não é correção. */
export function corrections(read: DraftEntry[], now: DraftEntry[]): { slug: string; read: string | null; corrected: string | null }[] {
  if (now.length === 0 || now.some((e) => e.raw.trim() === '')) return [];
  const before = new Map(read.map((e) => [e.slug, e.raw]));
  const after = new Map(now.map((e) => [e.slug, e.raw]));
  return [...new Set([...before.keys(), ...after.keys()])]
    .filter((slug) => before.get(slug) !== after.get(slug))
    .map((slug) => ({ slug, read: before.get(slug) ?? null, corrected: after.get(slug) ?? null }));
}

export function logCorrection(readId: string, weapon: string, changes: ReturnType<typeof corrections>) {
  send('print_corrected', readId, { weapon, changes });
}
