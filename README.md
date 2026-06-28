# Sistema de Cadastro — Passageiros, Fornecedores, Guias, Motoristas e Veículos

Projeto simples com:
- **Front-end**: React (Vite)
- **API**: Node.js + Express + Prisma
- **Banco de dados**: PostgreSQL

Toda a aplicação (banco, API e front-end) roda em containers Docker
isolados, com sua própria versão de Node — **sem precisar instalar ou
alterar nada no Node.js do servidor.**

## Estrutura de pastas

```
cadastro-sistema/
├── docker-compose.yml       # orquestra postgres + api + frontend
├── database/
│   └── init.sql              # script SQL que cria as 5 tabelas
├── api/                       # back-end (Node + Express + Prisma)
│   ├── Dockerfile
│   ├── prisma/schema.prisma
│   └── src/
└── frontend/                  # front-end (React + Vite)
    ├── Dockerfile
    └── src/
```

## Opção 1 — Você JÁ TEM um Postgres rodando no servidor

Se for o seu caso (como você mencionou), faça assim:

1. Abra o `docker-compose.yml` e **remova (ou comente) o serviço `postgres`**.
2. No serviço `api`, ajuste a variável `DATABASE_URL` para apontar para
   o seu container existente. Use `host.docker.internal` no lugar de
   `localhost`, e troque usuário/senha/porta/nome do banco pelos valores
   reais do seu container:
   ```yaml
   DATABASE_URL: "postgresql://SEU_USUARIO:SUA_SENHA@host.docker.internal:5432/SEU_BANCO"
   ```
3. Confirme que esse Postgres já tem as tabelas criadas (você já fez isso
   com o `init.sql`, então está ok).
4. Suba a API e o front-end:
   ```bash
   docker compose up -d --build api frontend
   ```

## Opção 2 — Subir tudo do zero (Postgres + API + Front-end)

Se preferir deixar o Docker Compose cuidar de tudo, incluindo o banco:

```bash
docker compose up -d --build
```

Isso vai:
1. Criar o container do Postgres e popular as tabelas via `init.sql`.
2. Buildar a imagem da API (Node 22) e instalar as dependências dentro do container.
3. Buildar a imagem do front-end (Node 22) e iniciar o Vite.

## Acessando

- API: http://localhost:3001
- Front-end: http://localhost:5173

> Se estiver acessando de outra máquina (não do próprio servidor),
> troque `localhost` pelo IP/endereço do servidor.

## Comandos úteis

```bash
docker compose ps              # ver os containers rodando
docker compose logs -f api     # acompanhar os logs da API
docker compose logs -f frontend
docker compose down            # parar tudo
docker compose up -d --build   # rebuildar e subir de novo após alterações no código
```

> Os volumes configurados no `docker-compose.yml` (`./api:/app` e
> `./frontend:/app`) fazem o container refletir as alterações de código
> automaticamente — não é necessário rebuildar a cada mudança, só quando
> você alterar o `package.json` (novas dependências).

## Por que essa abordagem?

Como o servidor já tem outros sistemas usando uma versão mais antiga do
Node.js, instalar uma versão nova diretamente no sistema operacional
poderia quebrar esses outros sistemas. Rodando a API e o front-end em
containers Docker, cada um leva sua própria versão do Node (22, nesse
caso) isolada — o Node do servidor continua intocado.

## Possíveis próximos passos

- Adicionar validação mais robusta nos formulários (ex: máscara de CPF/CNPJ).
- Adicionar autenticação (login) antes de liberar o acesso às telas.
- Criar testes automatizados para as rotas da API.
