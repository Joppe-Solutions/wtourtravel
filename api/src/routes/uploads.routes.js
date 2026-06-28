const express = require('express');
const fs = require('fs/promises');
const jwt = require('jsonwebtoken');
const { resolveEvidenceFilePath } = require('../lib/checkpoint-evidence');

const router = express.Router();

function autenticarPainelOuMotorista(req, res, next) {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) {
    return res.status(401).json({ erro: 'Não autorizado' });
  }

  try {
    const payload = jwt.verify(header.slice(7), process.env.JWT_SECRET);
    if (payload.type === 'driver' && payload.motoristaId) {
      req.motoristaId = payload.motoristaId;
      return next();
    }
    if (payload.id && !payload.type) {
      req.usuario = payload;
      return next();
    }
    if (payload.type === 'integration') {
      return next();
    }
    return res.status(401).json({ erro: 'Token inválido' });
  } catch {
    return res.status(401).json({ erro: 'Token inválido ou expirado' });
  }
}

router.get(
  '/checkpoint-evidence/:reservaId/:checkpointId/:filename',
  autenticarPainelOuMotorista,
  async (req, res) => {
    try {
      const filePath = resolveEvidenceFilePath(
        req.params.reservaId,
        req.params.checkpointId,
        req.params.filename,
      );
      if (!filePath) return res.status(400).json({ erro: 'Arquivo inválido' });

      await fs.access(filePath);
      res.type('image/jpeg');
      return res.sendFile(filePath);
    } catch {
      return res.status(404).json({ erro: 'Evidência não encontrada' });
    }
  },
);

module.exports = router;
