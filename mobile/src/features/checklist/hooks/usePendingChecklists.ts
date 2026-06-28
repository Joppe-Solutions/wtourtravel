import { useCallback, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';

import { checklistApi } from '@/services/api/checklist-service';
import { useAuthStore } from '@/features/auth/store/authStore';
import type { PendingChecklist } from '@/types/checklist';

export function usePendingChecklists() {
  const driver = useAuthStore((s) => s.driver);
  const [pending, setPending] = useState<PendingChecklist[]>([]);
  const [loading, setLoading] = useState(false);

  const refresh = useCallback(async () => {
    if (!driver) {
      setPending([]);
      return;
    }
    setLoading(true);
    try {
      const items = await checklistApi.listPending(driver);
      setPending(items);
    } catch {
      setPending([]);
    } finally {
      setLoading(false);
    }
  }, [driver]);

  useFocusEffect(
    useCallback(() => {
      void refresh();
    }, [refresh]),
  );

  return { pending, loading, refresh };
}
