import { MMKV } from 'react-native-mmkv';

/**
 * Storage principal do app (preferências, cache leve, fila de mutações).
 * Para dados sensíveis (tokens), usamos uma instância separada com `encryptionKey`.
 *
 * As instâncias são criadas com lazy initialization para evitar problemas
 * de timing quando o módulo nativo ainda não está pronto.
 */

const lazyMMKV = (factory: () => MMKV): MMKV => {
  const cache = { instance: null as MMKV | null };
  return new Proxy({} as MMKV, {
    get(_target, prop, receiver) {
      if (!cache.instance) {
        cache.instance = factory();
      }
      const value = Reflect.get(cache.instance, prop, receiver);
      return typeof value === 'function' ? value.bind(cache.instance) : value;
    },
  });
};

export const appStorage = lazyMMKV(() => new MMKV({ id: 'wtt.driver.app' }));

export const secureStorage = lazyMMKV(
  () =>
    new MMKV({
      id: 'wtt.driver.secure',
      encryptionKey: 'wtt-driver-secure-v1',
    }),
);

/**
 * Adapter compatível com a interface esperada por Zustand `persist`.
 *
 * Zustand espera que `getItem` retorne `string | null | Promise<string | null>`,
 * e `setItem`/`removeItem` possam ser síncronos ou Promises.
 *
 * O wrapper adiciona try/catch para evitar que erros de storage
 * quebrem o fluxo do app (ex: storage não inicializado).
 */
export const createMMKVStorageAdapter = (storage: MMKV = appStorage) => ({
  getItem: (name: string): string | null => {
    try {
      const value = storage.getString(name);
      return value ?? null;
    } catch {
      return null;
    }
  },
  setItem: (name: string, value: string): void => {
    try {
      storage.set(name, value);
    } catch {
      // Storage indisponível — ignore silenciosamente
    }
  },
  removeItem: (name: string): void => {
    try {
      storage.delete(name);
    } catch {
      // Storage indisponível — ignore silenciosamente
    }
  },
});
