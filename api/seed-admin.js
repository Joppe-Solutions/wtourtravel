// seed-admin.js — cria o primeiro usuário administrador.
// Rode isso UMA VEZ: docker compose exec api node seed-admin.js
const bcrypt = require('bcryptjs');
const prisma = require('./src/prismaClient');

async function main() {
  const login = 'admin';
  const senha = 'admin123'; // troque depois do primeiro login!

  const existente = await prisma.usuario.findUnique({ where: { login } });
  if (existente) {
    console.log('Usuário "admin" já existe. Nada foi criado.');
    return;
  }

  const senhaHash = await bcrypt.hash(senha, 10);

  await prisma.usuario.create({
    data: { nome: 'Administrador', login, senhaHash, email: 'admin@sistema.com', perfil: 'Administrador', ativo: true },
  });

  console.log('Usuário administrador criado! Login: admin | Senha: admin123');
  console.log('IMPORTANTE: troque essa senha no cadastro de Usuários assim que possível.');
}

main().catch((e) => console.error(e)).finally(() => process.exit());