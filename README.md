# NeoOn QBCore - File Management System

<div align="center">

![NestJS](https://img.shields.io/badge/NestJS-E0234E?style=for-the-badge&logo=nestjs&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-007ACC?style=for-the-badge&logo=typescript&logoColor=white)
![AWS S3](https://img.shields.io/badge/AWS_S3-569A31?style=for-the-badge&logo=amazons3&logoColor=white)
![AWS EC2](https://img.shields.io/badge/AWS_EC2-FF9900?style=for-the-badge&logo=amazonec2&logoColor=white)
![Debian](https://img.shields.io/badge/Debian-A81D33?style=for-the-badge&logo=debian&logoColor=white)

**Sistema de gerenciamento de arquivos híbrido (Local + S3) para servidor FiveM QBCore**

[Documentação](#-visão-geral) • [Instalação](#-instalação) • [API](#-api-endpoints) • [Arquitetura](#-arquitetura)

</div>

---

## 📋 Visão Geral

Sistema modular de gerenciamento de arquivos construído com NestJS para servidores FiveM QBCore, executando em instância EC2 Debian com sincronização automática para AWS S3.

### 🎯 Características Principais

- **🚀 Performance Máxima**: Leitura direta do filesystem local (zero latência S3)
- **☁️ Backup Automático**: Sincronização em tempo real com AWS S3
- **💾 Memory-Efficient**: Streaming para arquivos grandes (500MB+)
- **🔒 Segurança**: Proteção contra path traversal e validação de extensões
- **🔄 Atomicidade**: Operações local-first garantem consistência
- **🛡️ Resiliência**: Circuit breaker pattern para tolerância a falhas S3

---

## 🏗️ Arquitetura

\`\`\`
┌─────────────────────────────────────────────────────────┐
│                    NestJS Application                   │
│                                                         │
│  ┌─────────────┐  ┌──────────────┐  ┌───────────────┐ │
│  │ FilesModule │  │  S3Module    │  │ ConfigModule  │ │
│  └──────┬──────┘  └──────┬───────┘  └───────────────┘ │
│         │                │                             │
│  ┌──────▼──────┐  ┌──────▼───────┐                    │
│  │FilesService │  │  S3Service   │  ← IAM Role        │
│  └──────┬──────┘  └──────┬───────┘                    │
│         │                │                             │
│  ┌──────▼───────────────┬▼───────┐                    │
│  │  StorageService               │                    │
│  │  (Filesystem Abstraction)     │                    │
│  └───────────────────────────────┘                    │
└─────────────────────────────────────────────────────────┘
         │                            │
         ▼                            ▼
┌─────────────────┐        ┌──────────────────┐
│  Local Storage  │        │   AWS S3 Bucket  │
│   (EC2 Disk)    │        │  driver-files-   │
│   ~/neoon-v1/   │        │  neoon-qbcore-v1 │
│   resources/    │        │                  │
└─────────────────┘        └──────────────────┘
    (Fonte Verdade)           (Backup/Sync)
\`\`\`

---

## 📦 Instalação

### Pré-requisitos

- **Node.js**: v18+ ou v20+
- **npm**: v9+
- **Sistema Operacional**: Debian/Ubuntu (EC2)
- **AWS**: Instância EC2 com IAM Role configurada

### 1. Clone o Repositório

\`\`\`bash
git clone https://github.com/seu-usuario/neoon-server-s3-ec2.git
cd neoon-server-s3-ec2
\`\`\`

### 2. Instale as Dependências

\`\`\`bash
npm install
\`\`\`

### 3. Configure Variáveis de Ambiente

\`\`\`bash
cp .env.example .env
\`\`\`

### 4. Configure Permissões Linux

\`\`\`bash
sudo bash setup-permissions.sh
\`\`\`

### 5. Execute a Aplicação

**Desenvolvimento:**
\`\`\`bash
npm run start:dev
\`\`\`

**Produção:**
\`\`\`bash
npm run build
npm run start:prod
\`\`\`

---

## 🌐 API Endpoints

### 🔍 Health Check

\`\`\`http
GET /files/health
\`\`\`

### 📁 Listar Arquivos

\`\`\`http
GET /files/list?path=qb-core
\`\`\`

### ⬆️ Upload de Arquivo

\`\`\`bash
curl -X POST http://localhost:3000/files/upload \\
  -F "file=@script.lua" \\
  -F "path=qb-core/server/script.lua"
\`\`\`

### ⬇️ Download de Arquivo

\`\`\`http
GET /files/download/qb-core/fxmanifest.lua
\`\`\`

### 🗑️ Deletar Arquivo

\`\`\`http
DELETE /files/qb-core/server/oldscript.lua
\`\`\`

Veja [api.http](./api.http) para exemplos completos.

---

## 🧪 Testando a API

O projeto inclui um arquivo **api.http** com exemplos prontos. Use o REST Client do VS Code ou curl.

---

## 🔐 Segurança

- ✅ Proteção contra path traversal
- ✅ Validação de extensões de arquivo
- ✅ Limite de upload (500MB)
- ✅ IAM Roles (sem credenciais hardcoded)
- ✅ Circuit breaker para resiliência S3

---

## 📚 Documentação

- [Guia de Permissões Linux](./PERMISSIONS.md)
- [Exemplos de API](./api.http)

---

<div align="center">

**Feito com ❤️ para o NeoOn RP**

</div>
