import type { ReactNode } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { kitchenQuery } from '../queries/kitchen.ts';

export function KitchenScreen() {
  const { t } = useTranslation();
  const { data: kitchen, isPending, isError, refetch } = useQuery(kitchenQuery);

  if (isPending) {
    return (
      <Screen>
        <p className="text-ink-soft">{t('kitchen.loading')}</p>
      </Screen>
    );
  }

  if (isError) {
    return (
      <Screen>
        <div role="alert" className="rounded-3xl bg-butter p-5 text-butter-ink">
          <p className="font-bold">{t('kitchen.error.title')}</p>
          <p className="mt-1">{t('kitchen.error.hint')}</p>
          <button
            type="button"
            onClick={() => void refetch()}
            className="mt-4 min-h-11 w-full rounded-2xl border-b-4 border-accent-edge bg-accent px-5 font-bold text-on-accent active:translate-y-0.5 active:border-b-2"
          >
            {t('kitchen.error.retry')}
          </button>
        </div>
      </Screen>
    );
  }

  return (
    <Screen>
      <h1 className="text-3xl font-extrabold">{kitchen.name}</h1>
      <p className="mt-6 rounded-3xl bg-peach p-5 text-peach-ink">{t('kitchen.empty')}</p>
    </Screen>
  );
}

function Screen({ children }: { children: ReactNode }) {
  return <main className="mx-auto max-w-md px-5 py-8">{children}</main>;
}
