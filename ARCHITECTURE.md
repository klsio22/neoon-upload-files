# 🏗️ Resumo da Arquitetura - NeoOn File Management System

## ✅ Sistema Implementado com Sucesso

### 📦 Estrutura Modular Completa

```
neoon-server-s3-ec2/
├── src/
│   ├── config/
│   │   └── configuration.ts              # ✅ Configurações centralizadas
│   ├── files/
│   │   ├── dto/
│   │   │   └── file-operation.dto.ts     # ✅ Validação com class-validator
│   │   ├── interfaces/
│   │   │   └── file.interface.ts         # ✅ Types TypeScript
│   │   ├── files.controller.ts           # ✅ REST Endpoints
│   │   ├── files.service.ts              # ✅ Lógica híbrida Local+S3
│   │   └── files.module.ts               # ✅ Módulo NestJS
│   ├── s3/
│   │   ├── s3.service.ts                 # ✅ AWS SDK v3 + Circuit Breaker
│   │   └── s3.module.ts                  # ✅ Módulo S3
│   ├── services/
│   │   └── storage.service.ts            # ✅ Abstração filesystem + Security
│   ├── app.module.ts                     # ✅ Root module
│   └── main.ts                           # ✅ Bootstrap com validação global
├── .env                                  # ✅ Configuração ambiente
├── .env.example                          # ✅ Template
├── api.http                              # ✅ Testes REST Client
├── PERMISSIONS.md                        # ✅ Guia Linux completo
├── setup-permissions.sh                  # ✅ Script automatizado
├── README.md                             # ✅ Documentação completa
├── .gitignore                            # ✅ Segurança
└── package.json                          # ✅ Dependências instaladas
```

---

## 🎯 Princípios Arquiteturais Implementados

### 1. **Hybrid Storage Strategy** ✅

- **Local filesystem = Fonte da Verdade** para operações GET
- **S3 = Camada de backup persistente** e distribuição
- **Atomicidade**: Todas as mutações (POST/PUT/DELETE) são locais primeiro

### 2. **Memory-Efficient Streaming** ✅

- `fs.createReadStream()` / `fs.createWriteStream()` exclusivamente
- AWS SDK v3 com `@aws-sdk/lib-storage` para multipart uploads
- Zero buffering de arquivos inteiros em memória
- Suporte a arquivos de 500MB+ em instância t2.micro

### 3. **NestJS Best Practices** ✅

- **3 Service Layers**:
  - `StorageService`: Abstração filesystem
  - `S3Service`: Integração AWS com circuit breaker
  - `FilesService`: Orquestração híbrida
- **DTOs com validação**: class-validator + class-transformer
- **Error handling robusto**: Rollback e logging estruturado
- **Health checks**: `/files/health` verifica local + S3

### 4. **Performance Optimizations** ✅

- GET/LIST leem disco local (latência zero S3)
- Sincronização S3 não-bloqueante
- Circuit breaker para tolerância a falhas (5 falhas → 60s cooldown)
- Validação de path traversal antes de qualquer I/O

---

## 🔐 Segurança Implementada

### Proteções

1. **Path Traversal Prevention** ✅

   ```typescript
   // StorageService valida todos os caminhos
   const absolutePath = path.resolve(this.basePath, sanitized);
   if (!absolutePath.startsWith(path.resolve(this.basePath))) {
     throw new BadRequestException('Path traversal detected');
   }
   ```

2. **File Extension Whitelist** ✅

   ```env
   ALLOWED_FILE_EXTENSIONS=.lua,.json,.png,.jpg,.jpeg,.ogg,.mp3,.wav,.ttf,.otf
   ```

3. **Size Limits** ✅

   ```typescript
   MAX_FILE_SIZE = 524288000; // 500MB
   ```

4. **IAM Role Authentication** ✅
   ```typescript
   credentials: fromInstanceMetadata({
     timeout: 1000,
     maxRetries: 3,
   });
   ```

---

## 🚀 API Endpoints Implementados

| Método | Endpoint               | Descrição                 | Fonte          |
| ------ | ---------------------- | ------------------------- | -------------- |
| GET    | `/files/health`        | Health check              | Local + S3     |
| GET    | `/files/list?path=...` | Lista arquivos/diretórios | **Local Only** |
| GET    | `/files/metadata/*`    | Metadados de arquivo      | Local          |
| GET    | `/files/download/*`    | Download com streaming    | Local          |
| POST   | `/files/upload`        | Upload multipart          | Local → S3     |
| DELETE | `/files/*`             | Remoção atômica           | Local → S3     |

---

## 💡 Casos de Uso QBCore

### 1. Listar recursos do servidor

```bash
curl http://localhost:3000/files/list?path=qb-core
```

**Response**: Lista de arquivos .lua, .json, diretórios, etc.

### 2. Upload de novo script

```bash
curl -X POST http://localhost:3000/files/upload \
  -F "file=@myscript.lua" \
  -F "path=qb-core/server/myscript.lua"
```

**Comportamento**:

1. Salva em `/home/admin/neoon-v1/resources/qb-core/server/myscript.lua`
2. Sincroniza com `s3://driver-files-neoon-qbcore-v1/qb-core/server/myscript.lua`

### 3. Download de configuração

```bash
curl -O http://localhost:3000/files/download/qb-core/config.json
```

**Comportamento**: Stream direto do disco local (zero AWS cost)

### 4. Remover script obsoleto

```bash
curl -X DELETE http://localhost:3000/files/qb-core/server/oldscript.lua
```

**Comportamento**:

1. Remove de `/home/admin/neoon-v1/resources/qb-core/server/oldscript.lua`
2. Remove de `s3://driver-files-neoon-qbcore-v1/qb-core/server/oldscript.lua`

---

## 🔄 Fluxo de Sincronização

### Cenário 1: Upload bem-sucedido (Happy Path)

```
1. Cliente envia arquivo
2. StorageService.saveFile() → Salva local ✅
3. S3Service.uploadFile() → Sync S3 ✅
4. Response: { localSaved: true, s3Synced: true }
```

### Cenário 2: S3 indisponível (Resiliente)

```
1. Cliente envia arquivo
2. StorageService.saveFile() → Salva local ✅
3. S3Service.uploadFile() → Falha (circuit open) ⚠️
4. Response: { localSaved: true, s3Synced: false, error: "S3 unavailable" }
5. Arquivo está disponível localmente
6. Retry manual ou queue necessário
```

### Cenário 3: Falha local (Rollback)

```
1. Cliente envia arquivo
2. StorageService.saveFile() → Falha (EACCESS) ❌
3. S3Service NÃO é chamado
4. Arquivo parcial é deletado automaticamente
5. Response: { success: false, error: "Permission denied" }
```

---

## ⚙️ Comandos de Deploy

### Desenvolvimento Local

```bash
# 1. Instalar dependências
npm install

# 2. Configurar .env
cp .env.example .env
# Editar LOCAL_RESOURCES_PATH=./resources

# 3. Criar diretório local
mkdir -p resources

# 4. Executar
npm run start:dev

# 5. Testar
curl http://localhost:3000/files/health
```

### Produção EC2 (Debian)

```bash
# 1. Clone do repositório
git clone <repo-url>
cd neoon-server-s3-ec2

# 2. Instalar Node.js (se necessário)
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt-get install -y nodejs

# 3. Instalar dependências
npm install

# 4. Configurar ambiente
cp .env.example .env
nano .env  # Ajustar para produção

# 5. Configurar permissões
sudo bash setup-permissions.sh

# 6. Build
npm run build

# 7. Deploy com PM2
npm install -g pm2
pm2 start dist/main.js --name neoon-file-server
pm2 save
pm2 startup

# 8. Verificar
pm2 logs neoon-file-server
curl http://localhost:3000/files/health
```

### Systemd Service (Alternativa ao PM2)

```bash
# Criar service
sudo nano /etc/systemd/system/neoon-file-server.service

# Conteúdo:
[Unit]
Description=NeoOn File Management Server
After=network.target

[Service]
Type=simple
User=admin
WorkingDirectory=/home/admin/neoon-server-s3-ec2
ExecStart=/usr/bin/node dist/main.js
Restart=on-failure
Environment=NODE_ENV=production

[Install]
WantedBy=multi-user.target

# Ativar e iniciar
sudo systemctl daemon-reload
sudo systemctl enable neoon-file-server
sudo systemctl start neoon-file-server
sudo systemctl status neoon-file-server
```

---

## 📊 Monitoramento

### Logs

```bash
# PM2
pm2 logs neoon-file-server --lines 100

# Systemd
sudo journalctl -u neoon-file-server -f

# Direto (dev)
npm run start:dev  # Logs aparecem no console
```

### Health Check Automation

```bash
# Cron para verificar a cada 5 minutos
*/5 * * * * curl -sf http://localhost:3000/files/health || systemctl restart neoon-file-server
```

### Métricas AWS CloudWatch (Opcional)

```bash
# Instalar CloudWatch Agent
wget https://s3.amazonaws.com/amazoncloudwatch-agent/debian/amd64/latest/amazon-cloudwatch-agent.deb
sudo dpkg -i amazon-cloudwatch-agent.deb

# Configurar para monitorar logs da aplicação
```

---

## 🎓 Comandos de Permissão (Referência Rápida)

```bash
# Criar estrutura
sudo mkdir -p /home/admin/neoon-v1/resources

# Proprietário
sudo chown -R admin:admin /home/admin/neoon-v1/resources

# Permissões base
sudo chmod 755 /home/admin/neoon-v1/resources

# Recursivo (diretórios: 755, arquivos: 644)
sudo find /home/admin/neoon-v1/resources -type d -exec chmod 755 {} \;
sudo find /home/admin/neoon-v1/resources -type f -exec chmod 644 {} \;
```

Veja [PERMISSIONS.md](./PERMISSIONS.md) para detalhes completos.

---

## 📚 Arquivos de Documentação

| Arquivo                | Descrição                                |
| ---------------------- | ---------------------------------------- |
| `README.md`            | Overview completo do projeto             |
| `PERMISSIONS.md`       | Guia detalhado de permissões Linux + IAM |
| `api.http`             | Exemplos práticos de todas as rotas      |
| `ARCHITECTURE.md`      | Este arquivo - resumo técnico            |
| `.env.example`         | Template de configuração                 |
| `setup-permissions.sh` | Script de automação                      |

---

## ✅ Checklist de Validação

Após deploy, verificar:

- [ ] `npm run build` sem erros
- [ ] `.env` configurado corretamente
- [ ] Diretório `/home/admin/neoon-v1/resources` existe e tem permissões corretas
- [ ] IAM Role anexada à instância EC2
- [ ] Bucket S3 `driver-files-neoon-qbcore-v1` acessível
- [ ] Porta 3000 aberta no Security Group
- [ ] `/files/health` retorna `{ success: true }`
- [ ] Upload de teste funciona: `curl -X POST ... -F "file=@test.lua"`
- [ ] Lista retorna arquivos: `curl http://localhost:3000/files/list`
- [ ] Logs não mostram erros críticos

---

## 🔧 Troubleshooting Rápido

| Problema                    | Solução                                                    |
| --------------------------- | ---------------------------------------------------------- |
| `EACCES: permission denied` | `sudo chown -R $USER:$USER /home/admin/neoon-v1/resources` |
| `S3 Access Denied`          | Verificar IAM Role: `aws sts get-caller-identity`          |
| `Cannot find module`        | `rm -rf node_modules && npm install`                       |
| `Port 3000 already in use`  | `sudo lsof -ti:3000 \| xargs kill -9`                      |
| Circuit breaker aberto      | Aguardar 60s ou reiniciar aplicação                        |

---

## 🎉 Conclusão

Sistema completo de gerenciamento de arquivos modular para QBCore implementado com:

✅ **Arquitetura híbrida** (Local + S3)  
✅ **Streaming eficiente** para arquivos grandes  
✅ **Segurança robusta** (path traversal, validação, IAM)  
✅ **Resiliência** (circuit breaker, rollback)  
✅ **Documentação completa**  
✅ **Scripts de automação**  
✅ **API testável** (api.http)

**Pronto para produção! 🚀**

---

**Data**: Fevereiro 2026  
**Arquiteto**: Senior Cloud Systems Architect  
**Projeto**: NeoOn QBCore - File Management System
