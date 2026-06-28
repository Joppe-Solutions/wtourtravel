import forge from 'node-forge';

/**
 * Criptografa senha com RSA-OAEP SHA-1 (mesmo fluxo do frontend admin).
 */
export const encryptPassword = async (password: string, publicKeyPem: string): Promise<string> => {
  const pem = publicKeyPem.trim();
  const publicKey = forge.pki.publicKeyFromPem(pem);
  const encrypted = publicKey.encrypt(password, 'RSA-OAEP', {
    md: forge.md.sha1.create(),
    mgf1: { md: forge.md.sha1.create() },
  });
  return forge.util.encode64(encrypted);
};

export const isCryptoAvailable = (): boolean => true;
