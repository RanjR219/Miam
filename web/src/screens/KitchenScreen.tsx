import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { kitchenQuery } from '../queries/kitchen.ts';

export function KitchenScreen() {
  const { t } = useTranslation();
  const { data: kitchen, isPending, isError, refetch } = useQuery(kitchenQuery);

  if (isPending) {
    return <p>{t('kitchen.loading')}</p>;
  }

  if (isError) {
    return (
      <div role="alert">
        <p>{t('kitchen.error.title')}</p>
        <p>{t('kitchen.error.hint')}</p>
        <button type="button" className="min-h-11" onClick={() => void refetch()}>
          {t('kitchen.error.retry')}
        </button>
      </div>
    );
  }

  return (
    <main>
      <h1>{kitchen.name}</h1>
      <p>{t('kitchen.empty')}</p>
    </main>
  );
}
