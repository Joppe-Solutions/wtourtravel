import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';

import {
  clearDriverToken,
  getDriverToken,
  hasValidDriverSession,
  loginDriver,
  DRIVER_SESSION_EXPIRED_MESSAGE,
} from '@/services/api/driver-auth';
import { employeesApi } from '@/services/api/endpoints';
import { ensureIntegrationToken, clearIntegrationToken } from '@/services/api/httpClient';
import { getApiUrl } from '@/services/api/env';
import { mapApiEmployeeToDriverProfile } from '@/services/api/mappers';
import { createMMKVStorageAdapter, appStorage } from '@/services/storage';
import { DriverProfile } from '@/types/domain';

type AuthState = {
  driver: DriverProfile | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  errorMessage: string | null;
};

type AuthActions = {
  login: (accessCode: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  logout: () => Promise<void>;
  clearError: () => void;
  initializeToken: () => Promise<boolean>;
  /** Garante token de integração + sessão do motorista após rehydrate do storage. */
  syncSession: () => Promise<boolean>;
  /** Encerra sessão quando token do motorista expirou (401 em /v1/driver/*). */
  handleDriverAuthFailure: () => Promise<void>;
};

const INITIAL_STATE: AuthState = {
  driver: null,
  isAuthenticated: false,
  isLoading: false,
  errorMessage: null,
};

export const useAuthStore = create<AuthState & AuthActions>()(
  persist(
    (set, get) => ({
      ...INITIAL_STATE,

      initializeToken: async () => {
        const token = await ensureIntegrationToken();
        return !!token;
      },

      syncSession: async () => {
        const { isAuthenticated } = get();
        if (!isAuthenticated) {
          // Não bloqueia a abertura do app se a API estiver offline
          void ensureIntegrationToken();
          return false;
        }

        if (!hasValidDriverSession()) {
          clearIntegrationToken();
          clearDriverToken();
          set({
            driver: null,
            isAuthenticated: false,
            isLoading: false,
            errorMessage: DRIVER_SESSION_EXPIRED_MESSAGE,
          });
          return false;
        }

        await ensureIntegrationToken();
        return true;
      },

      handleDriverAuthFailure: async () => {
        clearDriverToken();
        set({
          driver: null,
          isAuthenticated: false,
          isLoading: false,
          errorMessage: DRIVER_SESSION_EXPIRED_MESSAGE,
        });
      },

      login: async (accessCode: string, password: string) => {
        set({ isLoading: true, errorMessage: null });

        try {
          const integrationToken = await ensureIntegrationToken();
          if (!integrationToken) {
            const msg = `Não foi possível conectar à API (${getApiUrl()}). Verifique se o servidor está rodando na porta 3005.`;
            if (__DEV__) {
              console.warn('[auth] Falha ao obter token de integração:', msg);
            }
            set({ isLoading: false, errorMessage: msg });
            return { ok: false, error: msg };
          }

          if (!password.trim()) {
            const msg = 'Informe sua senha do aplicativo.';
            set({ isLoading: false, errorMessage: msg });
            return { ok: false, error: msg };
          }

          const driverLogin = await loginDriver(accessCode, password);

          if (!getDriverToken()) {
            throw new Error('Login do motorista não gerou sessão válida. Tente novamente.');
          }

          let driver: DriverProfile | null = null;

          if (driverLogin.employee) {
            driver = mapApiEmployeeToDriverProfile(driverLogin.employee, driverLogin.user);
          } else {
            const employees = await employeesApi.list();
            const matchingEmployee = employees.find(
              (emp) => emp.user?.driver_app_access_id === accessCode.trim(),
            );
            if (matchingEmployee) {
              driver = mapApiEmployeeToDriverProfile(matchingEmployee, matchingEmployee.user);
            }
          }

          if (!driver) {
            clearDriverToken();
            const msg = 'Perfil do motorista não encontrado após login.';
            set({ isLoading: false, errorMessage: msg });
            return { ok: false, error: msg };
          }

          set({
            driver,
            isAuthenticated: true,
            isLoading: false,
            errorMessage: null,
          });

          return { ok: true };
        } catch (err) {
          clearDriverToken();
          const message = formatNetworkError(err);
          set({ isLoading: false, errorMessage: message });
          return { ok: false, error: message };
        }
      },

      logout: async () => {
        clearIntegrationToken();
        clearDriverToken();
        set({ ...INITIAL_STATE });
      },

      clearError: () => set({ errorMessage: null }),
    }),
    {
      name: 'auth.profile',
      storage: createJSONStorage(() => createMMKVStorageAdapter(appStorage)),
      partialize: (state) => ({
        driver: state.driver,
        isAuthenticated: state.isAuthenticated,
      }),
      onRehydrateStorage: () => (state) => {
        if (state?.isAuthenticated && !getDriverToken()) {
          state.isAuthenticated = false;
          state.driver = null;
          state.errorMessage = DRIVER_SESSION_EXPIRED_MESSAGE;
        }
      },
    },
  ),
);

function formatNetworkError(err: unknown): string {
  if (err instanceof Error) {
    if (err.message === 'Network request failed' || err.message === 'Request timeout') {
      return 'Falha de rede. Verifique sua internet e tente novamente.';
    }
    return err.message;
  }
  return 'Não foi possível entrar. Tente novamente.';
}
