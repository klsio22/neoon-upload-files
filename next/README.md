# Neoon Upload - S3 File Upload Application

A minimal Next.js TypeScript application for uploading files to AWS S3. Features graceful handling of missing AWS credentials.

## Features

- ✨ **TypeScript** - Full type safety
- 📤 **File Upload** - Simple drag-and-drop interface
- ☁️ **AWS S3 Integration** - Automatic upload to S3
- 🚫 **No Errors on Missing Credentials** - LOCAL_ONLY mode fallback
- 📦 **Image Processing** - Automatic resizing with Sharp
- 🎨 **Tailwind CSS** - Modern UI

## Setup

### Installation

```bash
npm install
```

### Configuration (Optional)

Create `.env.local` (copy from `.env.example`):

```env
AWS_BUCKET_NAME=your-bucket-name
AWS_BUCKET_REGION=us-east-1
AWS_ACCESS_KEY=your-access-key
AWS_SECRET_ACCESS_KEY=your-secret-access-key
```

**Note:** AWS credentials are optional. App works without them in LOCAL_ONLY mode.

## Run the app

```bash
npm run dev
```

Visit at [localhost 3000](http://localhost:3000)

## API

- `POST /api/upload` - Upload file to S3
- `GET /api/upload` - Health check

## Technologies

- Next.js 16+ | TypeScript 5+ | Tailwind CSS | AWS SDK v3 | Sharp