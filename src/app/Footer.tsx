import { useI18n } from '../i18n/index.ts';

const PRICES_SOURCE_URL = 'https://www-static.warframe.com/repos/weeklyRivensPC.json';

const REPO_URL = 'https://github.com/caiomdias/warframe-companion';

const LINK = 'underline underline-offset-4 hover:text-ink';

/** De onde vêm os dados, e o vínculo que o app não tem. */
export function Footer() {
  const { t } = useI18n();
  return (
    <footer className="mt-auto space-y-1 px-4 pb-6 text-sm text-ink-soft md:px-8">
      <p className="max-w-prose">
        {t.footer.prices} <a href={PRICES_SOURCE_URL} target="_blank" rel="noreferrer" className={LINK}>{t.footer.pricesLink}</a>. {t.footer.meaning}
      </p>
      <p className="max-w-prose">
        {t.footer.weapons} <a href="https://warframe.market" target="_blank" rel="noreferrer" className={LINK}>warframe.market</a> {t.footer.and}{' '}
        <a href="https://github.com/WFCD/warframe-items" target="_blank" rel="noreferrer" className={LINK}>WFCD</a>. {t.footer.fan}
      </p>
      <p className="flex flex-wrap gap-x-6">
        <a href={`${REPO_URL}#como-o-roll-vira-nota`} target="_blank" rel="noreferrer" className={`${LINK} py-1`}>{t.footer.how}</a>
        <a href={REPO_URL} target="_blank" rel="noreferrer" className={`${LINK} py-1`}>{t.footer.contribute}</a>
      </p>
    </footer>
  );
}
