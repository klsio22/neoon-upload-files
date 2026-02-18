# Neoon Upload - File Manager

A **Google Drive-like** file manager built with Next.js and TypeScript for managing files and folders locally on the filesystem.

## Features

- ✨ **TypeScript** - Full type safety
- 📁 **Folder Navigation** - Browse local filesystem with intuitive folder structure
- 📤 **Bulk File Upload** - Upload single files or entire folder hierarchies
- 📤 **Folder Structure Preservation** - Maintains nested folder hierarchies automatically
- 📥 **File Download** - Download files from local storage
- 🗑️ **Delete Files/Folders** - Remove files and folders from filesystem
- ➕ **Create Folders** - Organize files into custom folders
- 🎨 **Modern UI** - Clean, responsive interface similar to Google Drive
- 📊 **File Info** - View file sizes and metadata
- 💾 **Large File Support** - Handle files up to 1GB each, 20GB total per upload
- 📦 **Empty File Support** - Accept and store files of any size, including empty (0 byte) files
- 🔄 **Batch Upload** - Upload 100k+ files in a single operation

## Setup

### Prerequisites

- Node.js 18+
- npm or yarn
- ~20GB of free disk space (for file storage)

### Installation

```bash
npm install
```

### Running the Application

```bash
# Development
npm run dev

# Production build
npm run build
npm start
```

Visit at [localhost:3000](http://localhost:3000)

## Project Structure

```
pages/
  ├── _app.tsx           # App wrapper
  ├── index.tsx          # File Explorer UI
  └── api/
      ├── upload.ts      # File upload handler (multipart/form-data)
      ├── manager.ts     # Folder management (list, delete, create)
      └── download.ts    # File download and streaming
server/
  └── fileManager.ts     # Filesystem utilities
public/
  └── resources/         # Local file storage directory
styles/
  └── globals.css        # Global styles
tsconfig.json            # TypeScript config
next.config.js           # Next.js config
```

## Technologies

- Next.js 16+ | TypeScript 5+ | Tailwind CSS | Formidable 3.5+ (multipart parsing)

## API Endpoints

### `GET /api/manager?dir=...`
List files and folders at a given directory.

**Query Parameters:**
- `dir` (optional) - Directory path relative to `/public/resources` (e.g., `folder/subfolder`)

**Response:**
```json
{
  "items": [
    {
      "name": "folder-name",
      "path": "folder-name",
      "type": "folder",
      "modifiedAt": "2024-02-17T10:30:00Z"
    },
    {
      "name": "file.jpg",
      "path": "file.jpg",
      "type": "file",
      "size": 1024000,
      "modifiedAt": "2024-02-17T10:30:00Z"
    }
  ]
}
```

### `POST /api/upload`
Upload files with automatic folder structure preservation.

**Features:**
- Accepts single files or folder hierarchies
- Automatically creates nested folders (parent → child)
- Supports up to **100k files per request**
- Handles files from **0 bytes to 1GB** each
- Maximum **100GB total per request**
- Preserves relative paths and folder structure

**Request:**
```
Content-Type: multipart/form-data
Body: 
  - file: File(s) - Can be single or multiple files from folder upload
  - dir: string - Directory where files will be uploaded
  - filePath_{index}: string - Relative path of each file (for folder uploads)
  - filePaths: JSON - Metadata mapping file indices to relative paths
```

**Response:**
```json
{
  "success": true,
  "message": "25 file(s) uploaded successfully",
  "uploadedCount": 25
}
```

**Examples:**

*Single file upload:*
```javascript
const formData = new FormData()
formData.append('file', fileInput.files[0])
formData.append('dir', 'uploads')
fetch('/api/upload', { method: 'POST', body: formData })
```

*Folder upload (structure preserved):*
```javascript
const formData = new FormData()
const files = folderInput.files // From <input type="file" webkitdirectory>

files.forEach((file, idx) => {
  formData.append('file', file)
  formData.append(`filePath_${idx}`, file.webkitRelativePath)
})

formData.append('filePaths', JSON.stringify(
  Array.from(files).reduce((acc, f, i) => ({
    ...acc,
    [i]: f.webkitRelativePath
  }), {})
))
formData.append('dir', 'uploads')

fetch('/api/upload', { method: 'POST', body: formData })
```

### `GET /api/download?path=...`
Download a file from local storage.

**Query Parameters:**
- `path` (required) - Full file path relative to `/public/resources`

**Response:** Binary file data with appropriate `Content-Type` and `Content-Disposition` headers

**Example:**
```javascript
const response = await fetch('/api/download?path=folder/subfolder/file.jpg')
const blob = await response.blob()
const url = URL.createObjectURL(blob)
const a = document.createElement('a')
a.href = url
a.download = 'file.jpg'
a.click()
```

### `POST /api/manager` (Create Folder)
Create a new folder.

**Request:**
```json
{
  "action": "createFolder",
  "dir": "parent-folder",
  "folderName": "new-folder"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Folder created successfully",
  "folderPath": "parent-folder/new-folder"
}
```

### `DELETE /api/manager?path=...`
Delete a file or folder.

**Query Parameters:**
- `path` (required) - File or folder path relative to `/public/resources`

**Response:**
```json
{
  "success": true,
  "message": "Item deleted successfully"
}
```

## Features in Detail

### 📁 Folder Navigation
- Breadcrumb navigation shows current directory location
- Click folders to navigate inside
- Click breadcrumbs to jump to any parent folder
- Real-time file listing with file sizes and modification dates

### 📤 Upload Files
- **Single File Upload**: Upload individual files to current folder
- **Folder Upload**: Upload entire folder hierarchies with structure preserved
  - Click folder upload button to select a folder with `<input type="file" webkitdirectory>`
  - All nested subfolders and files are automatically created
  - Works with deeply nested structures (unlimited nesting levels)
- **Empty File Support**: Accepts files of any size, including 0-byte (empty) files
- **Large File Support**: Each file can be up to 1GB
- **Batch Upload**: Upload up to 100,000 files in a single operation
- Total upload limit: 100GB per request

**Upload Flow Example:**
```
Local Folder Structure:        →  Uploaded to /public/resources/uploads/
Folder/
  ├── Documents/
  │   ├── report.pdf
  │   ├── notes.txt
  │   └── (empty file)
  └── Images/
      ├── photo1.jpg
      └── photo2.jpg
      
Result in Server:
uploads/
  ├── Documents/
  │   ├── report.pdf
  │   ├── notes.txt
  │   └── (empty file)
  └── Images/
      ├── photo1.jpg
      └── photo2.jpg
```

### ➕ Create Folders
- Click "New Folder" button in toolbar
- Enter folder name and confirm
- Folder appears immediately in file list
- Can be nested within any current directory

### 📥 Download Files
- Click "Download" on any file
- File is streamed from local storage
- Filename is automatically set in browser download

### 🗑️ Delete Files
- Click "Delete" to remove files or folders
- Confirmation dialog prevents accidents
- Recursively deletes folder contents
- Immediate removal from filesystem

## Storage Configuration

### File Storage Location
All uploaded files are stored in `public/resources/` directory relative to the project root.

**Directory Structure:**
```
project-root/
├── public/
│   └── resources/          # All user files stored here
│       ├── folder1/
│       │   ├── file.txt
│       │   └── subfolder/
│       │       └── file.pdf
│       └── folder2/
└── pages/
└── ...
```

### Disk Space Requirements
- **Minimum free space**: ~100GB recommended for typical usage
- **Temp directory**: `/public/resources/.tmp` (automatically cleaned after uploads)
- **Max file size**: 1GB per file
- **Max batch size**: 100GB per upload request
- **Max file count**: 100,000 files per upload request

## Limits & Performance

| Parameter | Limit | Notes |
|-----------|-------|-------|
| Max file size | 1GB | Per individual file |
| Max batch size | 100GB | Per upload request |
| Max file count | 100k | Files per upload |
| Nesting depth | Unlimited | Folder hierarchy levels |
| Filename length | 255 chars | OS filesystem limit |
| Min file size | 0 bytes | Empty files supported |
| API timeout | 10 minutes | For large uploads |

## Troubleshooting

### Upload fails with "Form parsing failed"
- Check disk space in `public/resources/`
- Verify file sizes don't exceed 1GB each
- Check temp directory isn't full (`public/resources/.tmp`)

### Large folder uploads timeout
- Increase `maxDuration` in Next.js config if needed
- Current default: 10 minutes (600 seconds)
- Ensure network connection is stable

### Permission denied errors
- Verify `public/resources/` directory permissions
- Ensure Node.js process has read/write access
- Check parent directories are writable