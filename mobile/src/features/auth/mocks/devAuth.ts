/**
 * Autenticação de desenvolvimento — DESABILITADA.
 *
 * O app agora usa a API Rails real para autenticação.
 * Este arquivo existe apenas para compatibilidade com imports
 * existentes e pode ser removido quando não houver mais referências.
 *
 * Fluxo real de autenticação:
 * 1. POST /v1/auth/token (client_credentials) → bearer token
 * 2. GET /v1/auth/password_public_key → RSA public key
 * 3. RSA-OAEP encrypt password
 * 4. POST /v1/users/login → user object
 */

// Mock auth desabilitado — usando API Rails real
export const DEV_AUTH_ENABLED=false;
export const DEV_TEST_CREDENTIALS={
  driverId: '',
  password: '',
} as const;

export const tryDevLogin = () => null;

export const formatNetworkError = (err: unknown): string => {
  if (err instanceof Error) {
    if (err.message === 'Network request failed') {
      return 'Falha de rede. Verifique sua internet e tente novamente.';
    }
    return err.message;
  }
  return 'Não foi possível entrar. Tente novamente.';
};
