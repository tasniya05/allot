import { Redirect } from 'expo-router';

import HistoryScreen from '@/app/history';
import { usePenSession } from '@/lib/penSession';

export default function HistoryTab() {
  const { state } = usePenSession();
  if (state.status === 'setup') return <Redirect href="/" />;
  return <HistoryScreen showHeader={false} />;
}
