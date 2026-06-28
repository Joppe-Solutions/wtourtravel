/**
 * Cria usuário admin inicial se não existir.
 */
const path = require('path');
const apiRoot = path.resolve(__dirname, '../api');

require(path.join(apiRoot, 'node_modules/dotenv')).config({ path: path.join(apiRoot, '.env') });
const bcrypt = require(path.join(apiRoot, 'node_modules/bcryptjs'));
const { PrismaClient } = require(path.join(apiRoot, 'node_modules/@prisma/client'));

const prisma = new PrismaClient();

const ADMIN_LOGIN = 'admin';
const ADMIN_EMAIL = 'admin@wtourtravel.com';
const ADMIN_NAME = 'Administrador';
const ADMIN_PASSWORD = process.env.SEED_ADMIN_PASSWORD || 'Admin@2026!';

async function main() {
  const existing = await prisma.usuario.findUnique({ where: { login: ADMIN_LOGIN } });
  if (existing) {
    console.log('Admin já existe:', ADMIN_LOGIN);
    return;
  }

  const senhaHash = await bcrypt.hash(ADMIN_PASSWORD, 10);
  await prisma.usuario.create({
    data: {
      nome: ADMIN_NAME,
      login: ADMIN_LOGIN,
      email: ADMIN_EMAIL,
      senhaHash,
      perfil: 'admin',
      ativo: true,
    },
  });

  const fs = require('fs');
  fs.writeFileSync(
    '/root/cadastro-admin-credentials.txt',
    `login: ${ADMIN_LOGIN}\nsenha: ${ADMIN_PASSWORD}\nemail: ${ADMIN_EMAIL}\n`,
    { mode: 0o600 },
  );
  console.log('Admin criado:', ADMIN_LOGIN);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
