# 🔐 Autenticação - Neoon Upload Files

## Credenciais de Teste

Após rodar o seed, você terá um usuário de teste disponível:

- **Email:** `test@example.com`
- **Senha:** `password123`

## Como Usar

### 1. **Criar Novo Usuário**
- Acesse: `http://localhost:3000/sign-up`
- Preencha: Nome, Email e Senha
- Clique em "Sign Up" para registrar

### 2. **Fazer Login**
- Acesse: `http://localhost:3000/sign-in`
- Use o email e senha registrados
- Após login, será redirecionado para o gerenciador de arquivos

### 3. **Fazer Logout**
- Clique no botão "🚪 Logout" no header do gerenciador
- Será redirecionado para `/sign-in`

## Sistema de Autenticação

**Tipo:** Nativo Next.js com JWT (sem dependências de terceiros para auth)

**Componentes:**
- **JWT Tokens:** Utilizados para manter sessão
- **Cookies HttpOnly:** Armazenam o token de forma segura
- **Prisma + SQLite:** Armazenam dados de usuários

## Arquivos Criados

```
lib/
  ├─ auth.ts                  # Arquivo legado (mantido para compatibilidade)
  ├─ auth-client.ts           # Cliente para chamar endpoints de auth
  ├─ auth-utils.ts            # Funções de autenticação (hash, JWT, etc)
  └─ prisma.ts                # Instância do Prisma Client

app/
  ├─ (auth)/
  │   ├─ layout.tsx           # Layout para páginas de autenticação
  │   ├─ sign-in/
  │   │   └─ page.tsx         # Página de login
  │   └─ sign-up/
  │       └─ page.tsx         # Página de registro
  └─ api/
      └─ auth/
          ├─ [...]all]/route.ts  # Rota legada (desabilitada)
          ├─ sign-in/route.ts    # Endpoint de login
          ├─ sign-up/route.ts    # Endpoint de registro
          ├─ logout/route.ts     # Endpoint de logout
          └─ session/route.ts    # Endpoint de verificação de sessão

components/
  ├─ ProtectedRoute.tsx        # Componente que protege rotas
  └─ LogoutButton.tsx          # Botão de logout no header

prisma/
  ├─ schema.prisma            # Modelos de dados (User, Session)
  ├─ seed.ts                  # Script para popular banco com dados de teste
  └─ migrations/              # Histórico de migrações

.env                           # Variáveis de ambiente (DATABASE_URL, BETTER_AUTH_SECRET, etc)
dev.db                        # Banco de dados SQLite (gerado após migrate)
```

## Fluxo de Autenticação

1. **Registro:** Usuário acessa `/sign-up`
   - Preenche formulário (nome, email, senha)
   - Frontend envia POST para `/api/auth/sign-up`
   - Servidor valida, hasheia senha com bcrypt, e salva no banco
   - JWT token criado e armazenado em cookie HttpOnly
   - Usuário redirecionado para `/` (app)

2. **Login:** Usuário acessa `/sign-in`
   - Preenche email e senha
   - Frontend envia POST para `/api/auth/sign-in`
   - Servidor valida credenciais contra banco de dados
   - JWT token criado e armazenado em cookie HttpOnly
   - Usuário redirecionado para `/` (app)

3. **Proteção de Rota:** Componente `ProtectedRoute`
   - Verifica se existe sessão válida via `/api/auth/session`
   - Se não autenticado, redireciona para `/sign-in`
   - Se autenticado, exibe conteúdo protegido

4. **Logout:**
   - Clica em "🚪 Logout" no header
   - Frontend chama `/api/auth/logout`
   - Servidor remove o cookie de sessão
   - Usuário redirecionado para `/sign-in`

## Scripts Disponíveis

```bash
# Instalar dependências
npm install

# Rodar em desenvolvimento
npm run dev

# Gerar cliente Prisma
npx prisma generate

# Criar/aplicar migrações
npx prisma migrate dev

# Resetar banco de dados
npx prisma migrate reset

# Visualizar/editar dados no banco
npx prisma studio

# Popular banco com dados de teste
npm run seed
```

## Segurança

- ✅ Senhas hasheadas com bcrypt (10 rounds)
- ✅ JWT tokens com expiração (7 dias)
- ✅ Cookies HttpOnly (não acessíveis via JavaScript)
- ✅ Validação de email único no banco
- ✅ Senha mínima de 8 caracteres
- ⚠️ **Para produção:** Mudar `BETTER_AUTH_SECRET` para uma chave segura e aleatória

## Próximas Melhorias (Opcional)

- Email verification
- Password reset
- Two-factor authentication
- OAuth (Google, GitHub)
- Rate limiting em endpoints de auth
- CSRF protection

