# Neoon Upload - S3 File Manager

A **Google Drive-like** file manager built with Next.js and TypeScript for managing files and folders in AWS S3.

## Features

- ✨ **TypeScript** - Full type safety
- 📁 **Folder Navigation** - Browse S3 with an intuitive folder structure
- 📤 **File Upload** - Upload files directly to S3 buckets
- 📥 **File Download** - Download files with signed URLs
- 🗑️ **Delete Files/Folders** - Remove files and folders from S3
- ➕ **Create Folders** - Organize files into custom folders
- 🚫 **Graceful Degradation** - Works without AWS credentials in LOCAL_ONLY mode
- 🎨 **Modern UI** - Clean, responsive interface similar to Google Drive
- 📊 **File Info** - View file sizes and metadata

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

## Project Structure

```
pages/
  ├── _app.tsx           # App wrapper
  ├── index.tsx          # S3 File Explorer
  └── api/
      ├── upload.ts      # File upload API
      └── files.ts       # File management API (list, delete, create)
server/
  └── s3.ts              # S3 utilities & client
styles/
  └── globals.css        # Global styles
tsconfig.json            # TypeScript config
next.config.ts           # Next.js config
```

## Technologies

- Next.js 16+ | TypeScript 5+ | Tailwind CSS | AWS SDK v3 | Sharp

## API Endpoints

### `GET /api/files?prefix=...`
List files and folders at a given prefix.

**Response:**
```json
{
  "items": [
    {
      "name": "folder-name",
      "key": "folder-name/",
      "type": "folder"
    },
    {
      "name": "file.jpg",
      "key": "file.jpg",
      "type": "file",
      "size": 1024000,
      "lastModified": "2024-02-17T..."
    }
  ]
}
```

### `POST /api/upload`
Upload a file to S3.

**Request:**
```
Content-Type: multipart/form-data
Query: prefix=... (optional)
Body: { file: File }
```

**Response:**
```json
{
  "success": true,
  "fileName": "a1b2c3d4...",
  "originalName": "photo.jpg",
  "size": 1024000
}
```

### `POST /api/files` (Create Folder)
Create a new folder.

**Request:**
```json
{
  "action": "createFolder",
  "prefix": "parent-folder/",
  "folderName": "new-folder"
}
```

### `DELETE /api/files?key=...`
Delete a file or folder.

## Features in Detail

### 📁 Folder Navigation
- Breadcrumb navigation to see your current location
- Click folders to navigate inside
- Click breadcrumbs to jump to any parent folder

### 📤 Upload Files
- Upload files directly to the current folder
- Files are automatically processed and resized by Sharp
- Supports drag-and-drop (CSS ready)

### ➕ Create Folders
- Click "New Folder" button
- Enter folder name and create
- Folders appear immediately in the file list

### 📥 Download Files
- Click "Download" on any file
- Generates signed URL (24-hour expiry)
- Opens in new tab

### 🗑️ Delete Files
- Click "Delete" to remove files or folders
- Confirmation dialog prevents accidents

## Environment Variables

| Variable | Required | Description |
|----------|----------|-------------|
| `AWS_BUCKET_NAME` | No | S3 bucket name |
| `AWS_BUCKET_REGION` | No | AWS region (e.g., us-east-1) |
| `AWS_ACCESS_KEY` | No | AWS access key ID |
| `AWS_SECRET_ACCESS_KEY` | No | AWS secret access key |