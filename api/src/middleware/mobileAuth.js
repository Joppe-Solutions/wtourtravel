const jwt = require('jsonwebtoken');

function getIntegrationCredentials() {
  return {
    clientId: process.env.MOBILE_CLIENT_ID || 'cadastro_mobile',
    clientSecret: process.env.MOBILE_CLIENT_SECRET || 'cadastro_mobile_dev_secret',
  };
}

function signIntegrationToken() {
  const expiresAt = new Date(Date.now() + 25 * 60 * 1000);
  const access_token = jwt.sign(
    { type: 'integration' },
    process.env.JWT_SECRET,
    { expiresIn: '25m' },
  );
  return { access_token, expires_at: expiresAt.toISOString() };
}

function signDriverToken(motorista) {
  const expiresAt = new Date(Date.now() + 8 * 60 * 60 * 1000);
  const access_token = jwt.sign(
    {
      type: 'driver',
      motoristaId: motorista.id,
      codigoAcesso: motorista.codigoAcesso,
    },
    process.env.JWT_SECRET,
    { expiresIn: '8h' },
  );
  return { access_token, expires_at: expiresAt.toISOString() };
}

function autenticarIntegracao(req, res, next) {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Token de integração ausente' });
  }
  try {
    const payload = jwt.verify(header.slice(7), process.env.JWT_SECRET);
    if (payload.type !== 'integration') {
      return res.status(401).json({ error: 'Token inválido' });
    }
    next();
  } catch {
    return res.status(401).json({ error: 'Token inválido ou expirado' });
  }
}

function autenticarMotorista(req, res, next) {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Sessão do motorista ausente' });
  }
  try {
    const payload = jwt.verify(header.slice(7), process.env.JWT_SECRET);
    if (payload.type !== 'driver' || !payload.motoristaId) {
      return res.status(401).json({ error: 'Sessão inválida' });
    }
    req.motoristaId = payload.motoristaId;
    next();
  } catch {
    return res.status(401).json({ error: 'Sessão expirada' });
  }
}

function autenticarIntegracaoOuMotorista(req, res, next) {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Não autorizado' });
  }
  try {
    const payload = jwt.verify(header.slice(7), process.env.JWT_SECRET);
    if (payload.type === 'driver' && payload.motoristaId) {
      req.motoristaId = payload.motoristaId;
      req.authType = 'driver';
      return next();
    }
    if (payload.type === 'integration') {
      req.authType = 'integration';
      return next();
    }
    return res.status(401).json({ error: 'Token inválido' });
  } catch {
    return res.status(401).json({ error: 'Token inválido ou expirado' });
  }
}

module.exports = {
  getIntegrationCredentials,
  signIntegrationToken,
  signDriverToken,
  autenticarIntegracao,
  autenticarMotorista,
  autenticarIntegracaoOuMotorista,
};
