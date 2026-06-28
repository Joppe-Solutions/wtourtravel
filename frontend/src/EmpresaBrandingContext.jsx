import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { buscarBrandingEmpresa } from './api';
import { aplicarEmpresaBranding } from './utils/aplicarEmpresaBranding';

const EmpresaBrandingContext = createContext(null);

export function EmpresaBrandingProvider({ children }) {
  const [branding, setBranding] = useState(null);
  const [carregando, setCarregando] = useState(true);

  const recarregar = useCallback(async () => {
    try {
      const dados = await buscarBrandingEmpresa();
      setBranding(dados);
      aplicarEmpresaBranding(dados);
      return dados;
    } catch {
      return null;
    }
  }, []);

  useEffect(() => {
    recarregar().finally(() => setCarregando(false));
  }, [recarregar]);

  const valor = useMemo(() => ({ branding, carregando, recarregar }), [branding, carregando, recarregar]);

  return (
    <EmpresaBrandingContext.Provider value={valor}>
      {children}
    </EmpresaBrandingContext.Provider>
  );
}

export function useEmpresaBranding() {
  const ctx = useContext(EmpresaBrandingContext);
  if (!ctx) {
    throw new Error('useEmpresaBranding deve ser usado dentro de EmpresaBrandingProvider');
  }
  return ctx;
}
