import React, { useEffect } from 'react';

import { useBrandStore } from '@/theme/brandStore';

type Props = {
  children: React.ReactNode;
};

export const BrandProvider: React.FC<Props> = ({ children }) => {
  const loadBranding = useBrandStore((state) => state.loadBranding);

  useEffect(() => {
    void loadBranding();
  }, [loadBranding]);

  return <>{children}</>;
};
