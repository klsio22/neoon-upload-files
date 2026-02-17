# 🚀 Guia de Início Rápido - NeoOn File Management System

## ⚡ Setup em 5 Minutos

### 1️⃣ Clone e Instale (2 min)

```bash
git clone <repository-url>
cd neoon-server-s3-ec2
npm install
```

### 2️⃣ Configure o Ambiente (1 min)

```bash
cp .env.example .env
```

Edite `.env` com seus valores:

```env
LOCAL_RESOURCES_PATH=./resources  # Para dev local
# OU
LOCAL_RESOURCES_PATH=/home/admin/neoon-v1/resources  # Para EC2
```

### 3️⃣ Prepare o Diretório (30 segundos)

**Desenvolvimento Local:**

```bash
mkdir -p resources
```

**Produção EC2:**

```bash
sudo bash setup-permissions.sh
```

### 4️⃣ Execute (30 segundos)

**Desenvolvimento:**

```bash
npm run start:dev
```

**Produção:**

```bash
npm run build
npm run start:prod
```

### 5️⃣ Teste (1 min)

```bash
# Health check
curl http://localhost:3000/files/health

# Listar (deve mostrar array vazio ou arquivos existentes)
curl http://localhost:3000/files/list

# Upload de teste
echo "print('Hello QBCore')" > test.lua
curl -X POST http://localhost:3000/files/upload \
  -F "file=@test.lua" \
  -F "path=test.lua"

# Verificar se foi criado
curl http://localhost:3000/files/list
```

**✅ Se todos retornarem sucesso, está funcionando!**

---

## 🎯 Comandos Essenciais

### Listar Arquivos

```bash
# Raiz
curl http://localhost:3000/files/list

# Subdiretório
curl http://localhost:3000/files/list?path=qb-core
```

### Upload

```bash
curl -X POST http://localhost:3000/files/upload \
  -F "file=@myfile.lua" \
  -F "path=qb-core/server/myfile.lua"
```

### Download

```bash
curl -O http://localhost:3000/files/download/qb-core/server/myfile.lua
```

### Delete

```bash
curl -X DELETE http://localhost:3000/files/qb-core/server/myfile.lua
```

---

## 📋 Usando o REST Client (VS Code)

1. Instale a extensão [REST Client](https://marketplace.visualstudio.com/items?itemName=humao.rest-client)
2. Abra o arquivo `api.http`
3. Clique em "Send Request" acima de qualquer requisição
4. Veja os resultados instantaneamente

**Exemplo de requisição no api.http:**

```http
### Listar arquivos na raiz
GET http://localhost:3000/files/list
```

---

## 🔧 Solução Rápida de Problemas

### Porta 3000 em uso

```bash
# Matar processo na porta 3000
sudo lsof -ti:3000 | xargs kill -9

# Ou mudar a porta no .env
echo "PORT=3001" >> .env
```

### Erro de permissão

```bash
# Dev local
chmod 755 resources

# Produção EC2
sudo bash setup-permissions.sh
```

### S3 não conecta

```bash
# Verificar IAM Role (apenas EC2)
aws sts get-caller-identity

# Se não retornar nada, anexar role à instância via Console AWS
```

### Rebuild do zero

```bash
rm -rf node_modules package-lock.json dist
npm install
npm run build
```

---

## 📦 Deploy em Produção (EC2)

### Método 1: PM2 (Recomendado)

```bash
# 1. Build
npm run build

# 2. Instalar PM2
npm install -g pm2

# 3. Iniciar
pm2 start dist/main.js --name neoon-file-server

# 4. Auto-start após reboot
pm2 startup
pm2 save

# 5. Monitorar
pm2 logs neoon-file-server
pm2 monit
```

### Método 2: Systemd

```bash
# 1. Criar service
sudo nano /etc/systemd/system/neoon-file-server.service

# Copiar conteúdo de ARCHITECTURE.md

# 2. Ativar
sudo systemctl enable neoon-file-server
sudo systemctl start neoon-file-server

# 3. Verificar
sudo systemctl status neoon-file-server
```

---

## 🎓 Estrutura de Diretórios Recomendada (QBCore)

```bash
resources/
├── qb-core/
│   ├── server/
│   │   ├── commands.lua
│   │   ├── events.lua
│   │   └── main.lua
│   ├── client/
│   │   ├── main.lua
│   │   └── events.lua
│   ├── config/
│   │   └── config.json
│   └── fxmanifest.lua
├── assets/
│   ├── images/
│   └── fonts/
└── sounds/
    └── notifications/
```

---

## 🧪 Testar Upload Grande (500MB)

```bash
# Criar arquivo de teste 500MB
dd if=/dev/zero of=large-file.ogg bs=1M count=500

# Upload (deve levar alguns minutos)
curl -X POST http://localhost:3000/files/upload \
  -F "file=@large-file.ogg" \
  -F "path=sounds/large-file.ogg" \
  --progress-bar

# Verificar
curl http://localhost:3000/files/metadata/sounds/large-file.ogg
```

---

## 📊 Monitoramento Simples

### Script de monitoramento contínuo

```bash
#!/bin/bash
# monitor.sh - Executar em outra janela do terminal

while true; do
  clear
  echo "=== NeoOn File Server Status ==="
  echo ""
  curl -s http://localhost:3000/files/health | jq .
  echo ""
  echo "Last updated: $(date)"
  sleep 5
done
```

```bash
chmod +x monitor.sh
./monitor.sh
```

---

## 🔐 Segurança Básica

### Firewall (UFW)

```bash
# Permitir apenas porta 3000
sudo ufw allow 3000/tcp
sudo ufw enable
```

### Limitar acesso por IP (Nginx)

```nginx
location /files {
    allow 192.168.1.0/24;  # Sua rede
    deny all;

    proxy_pass http://localhost:3000;
}
```

---

## 📞 Próximos Passos

1. ✅ **Testou localmente?** Prossiga para deploy EC2
2. ✅ **Deploy EC2 OK?** Configure Nginx + SSL
3. ✅ **Sistema rodando?** Configure backups automáticos
4. ✅ **Tudo funcionando?** Monitore logs e métricas

---

## 📚 Mais Informações

- **Documentação completa**: [README.md](./README.md)
- **Arquitetura detalhada**: [ARCHITECTURE.md](./ARCHITECTURE.md)
- **Permissões Linux**: [PERMISSIONS.md](./PERMISSIONS.md)
- **Exemplos de API**: [api.http](./api.http)

---

## 💡 Dicas Pro

1. **Use PM2** para auto-restart e monitoramento
2. **Configure backups** diários do diretório resources/
3. **Monitore logs** com `pm2 logs` ou `journalctl`
4. **Teste health check** periodicamente
5. **Valide IAM Role** antes de debug S3

---

## ✅ Checklist de Validação Rápida

Execute este comando único para validar tudo:

```bash
echo "🔍 Validando NeoOn File Server..." && \
curl -sf http://localhost:3000/files/health && \
echo "✅ Health Check OK" && \
curl -sf http://localhost:3000/files/list > /dev/null && \
echo "✅ List Files OK" && \
echo "print('test')" > /tmp/test.lua && \
curl -sf -X POST http://localhost:3000/files/upload \
  -F "file=@/tmp/test.lua" \
  -F "path=test.lua" > /dev/null && \
echo "✅ Upload OK" && \
curl -sf -X DELETE http://localhost:3000/files/test.lua > /dev/null && \
echo "✅ Delete OK" && \
rm /tmp/test.lua && \
echo "" && \
echo "🎉 Todos os testes passaram! Sistema pronto para uso."
```

---

**Pronto! Seu sistema de gerenciamento de arquivos NeoOn está rodando! 🚀**

Precisa de ajuda? Consulte a documentação completa ou abra uma issue.
