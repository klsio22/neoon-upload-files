# Neoon S3 File Manager

A complete **Google Drive-like** S3 file management system with Next.js, TypeScript, and AWS SDK v3.

## 📋 Overview

This project provides a modern web interface for managing files and folders in AWS S3 buckets. It's built with:

- **Next.js 16** - React framework with API routes
- **TypeScript** - Full type safety
- **Tailwind CSS** - Beautiful, responsive UI
- **AWS SDK v3** - S3 operations with signed URLs
- **Sharp** - Image processing and resizing
- **Multer** - File upload handling

## 🗂️ Project Structure

```
.
├── next/                       # Next.js application
│   ├── pages/
│   │   ├── _app.tsx           # App wrapper
│   │   ├── index.tsx          # S3 File Explorer (main page)
│   │   └── api/
│   │       ├── upload.ts      # File upload endpoint
│   │       └── files.ts       # File management (list, delete, create)
│   ├── server/
│   │   └── s3.ts              # S3 client and utilities
│   ├── styles/
│   │   └── globals.css        # Global styles
│   ├── package.json
│   ├── tsconfig.json
│   ├── next.config.ts
│   └── README.md              # Detailed docs
├── CloudFrontSignedURL.md
├── InvalidateCloudfront.md
└── README.md                  # This file
```

## 🚀 Quick Start

### Prerequisites
- Node.js 18+
- npm or yarn
- AWS S3 bucket (optional - app works in LOCAL_ONLY mode without it)

### Installation

```bash
cd next
npm install
```

### Configuration

**Optional** - Create `.env.local` with AWS credentials:

```bash
cp .env.example .env.local
# Edit .env.local with your AWS details
```

### Run Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### Build for Production

```bash
npm run build
npm start
```

## ✨ Features

### Core Functionality
- 📁 **Browse S3 Folders** - Navigate through folder structure
- 📤 **Upload Files** - Upload files to current folder
- 📥 **Download Files** - Download with secure signed URLs (24-hour expiry)
- ➕ **Create Folders** - Organize files by creating folders
- 🗑️ **Delete Files** - Remove files and folders
- 🔍 **File Info** - View file sizes and timestamps

### Smart Features
- ✅ **Breadcrumb Navigation** - Always know where you are
- 📊 **File Sorting** - Folders first, then files alphabetically
- 🎨 **Icons** - Visual indicators for files and folders
- 📝 **File Size Display** - Human-readable file sizes (B, KB, MB)
- ⚠️ **Confirmation Dialogs** - Prevent accidental deletions
- 📱 **Responsive Design** - Works on desktop and mobile

### Error Handling
- 🚫 **AWS Optional** - Works without AWS credentials
- 💬 **User Feedback** - Clear success/error messages
- 🔄 **Auto-refresh** - Lists update after operations

## 🔌 API Endpoints

All endpoints are server-side only (not exposed to public S3):

### List Files & Folders
```
GET /api/files?prefix=folder/path/
```

Response:
```json
{
  "items": [
    { "name": "subfolder", "key": "folder/subfolder/", "type": "folder" },
    { "name": "file.jpg", "key": "folder/file.jpg", "type": "file", "size": 2048 }
  ]
}
```

### Upload File
```
POST /api/upload?prefix=folder/path/
Content-Type: multipart/form-data
Body: { file: <File> }
```

Response:
```json
{ "success": true, "fileName": "abc123...", "originalName": "photo.jpg" }
```

### Create Folder
```
POST /api/files
Content-Type: application/json
{
  "action": "createFolder",
  "prefix": "parent-folder/",
  "folderName": "new-folder"
}
```

### Delete File
```
DELETE /api/files?key=path/to/file.jpg
```

### Get Download URL
```
GET /api/files?key=path/to/file.jpg
```

Response:
```json
{ "url": "https://s3.amazonaws.com/bucket/file?signature=..." }
```

## ⚙️ Environment Variables

All optional - app works in LOCAL_ONLY mode without them:

| Variable | Description | Example |
|----------|-------------|---------|
| `AWS_BUCKET_NAME` | S3 bucket name | `my-bucket` |
| `AWS_BUCKET_REGION` | AWS region | `us-east-1` |
| `AWS_ACCESS_KEY` | IAM access key | `AKIA...` |
| `AWS_SECRET_ACCESS_KEY` | IAM secret key | `wJa...` |

## 🛠️ Technical Details

### TypeScript
- Strict mode enabled
- Full type coverage for API responses and S3 operations
- Interfaces for `S3Item` (file/folder) structures

### S3 Operations
- **ListObjectsV2** - List with delimiter for folder structure
- **PutObject** - Upload with Content-Type preservation
- **DeleteObject** - Remove files/folders
- **GetObject** - Generate signed URLs (24-hour expiry)

### Image Processing
- Sharp resizes uploads to max 1920x1080
- Preserves aspect ratio with "contain" fit
- Transparent background for images

### Error Handling
- Graceful degradation when AWS is not configured
- User-friendly error messages
- Confirmation dialogs for destructive operations
- Network error handling with retry capability

## 📝 Development

### Code Structure
- **Pages**: React components (`.tsx`)
- **API Routes**: Next.js API handlers (`.ts`)
- **Server**: Backend utilities (`.ts`)
- **Styles**: Tailwind CSS (no component libraries needed)

### Type Safety
- All API requests/responses typed
- React hooks with proper typing
- Error objects typed for axios responses

### Responsive Design
- Mobile-first Tailwind classes
- Grid layout adapts from 1 to 4 columns
- Touch-friendly button sizes

## 🔐 Security

- ✅ AWS credentials stored server-side only
- ✅ Signed URLs expire after 24 hours
- ✅ No direct S3 bucket access from client
- ✅ File operations validated on server
- ✅ Environment variables in `.env.local` (gitignored)

## 📚 Useful References

- [Neoon Next.js Documentation](./next/README.md) - Application docs
- [AWS SDK v3 JavaScript](https://docs.aws.amazon.com/AWSJavaScriptSDK/v3/)
- [S3 Signed URLs](https://docs.aws.amazon.com/AmazonS3/latest/userguide/PresignedUrlUploadObject.html)
- [Next.js API Routes](https://nextjs.org/docs/api-routes/introduction)

## 🚀 Deployment

### Vercel
```bash
npm install -g vercel
vercel
```

Add environment variables in Vercel dashboard.

### Docker
```bash
docker build -t neoon-s3-manager .
docker run -p 3000:3000 -e AWS_BUCKET_NAME=... neoon-s3-manager
```

### EC2 / Self-hosted
```bash
npm run build
npm start
```

## 🐛 Troubleshooting

### "AWS credentials not configured"
This is **not an error** - the app works in LOCAL_ONLY mode. Set environment variables to enable S3.

### Files not uploading
- Check AWS credentials in `.env.local`
- Verify S3 bucket exists and is accessible
- Check browser console for error details

### Signed URLs not working
- URLs are signed for 24 hours
- Ensure AWS region is correct
- Check IAM permissions include `s3:GetObject`

## 📦 Dependencies

See [next/package.json](./next/package.json) for complete list:

**Main:**
- `next` - React framework
- `@aws-sdk/client-s3` - S3 operations
- `axios` - HTTP client
- `multer` - File upload handling
- `sharp` - Image processing

**Dev:**
- `typescript` - Type safety
- `tailwindcss` - Styling
- ESLint & Prettier configs

## 📄 License

MIT

Examples of how to upload, download and delete files from S3 bucket using [multer](https://www.npmjs.com/package/multer) and the [AWS SDK for JavaScript v3](https://docs.aws.amazon.com/AWSJavaScriptSDK/v3/latest/index.html) Node.js. 

> Note:
> I used [Prisma](https://www.prisma.io/) with MySQL for the database and [tailwind](https://tailwindcss.com/) for the styling. These are irrelevant details for this example. Any database or styling would work. The important part is how the Node.js backend communicates with S3.

This repo contains 3 different examples:

* [Express & EJS](https://github.com/meech-ward/s3-get-put-and-delete/tree/master/express-ejs)
* [Express & React](https://github.com/meech-ward/s3-get-put-and-delete/tree/master/express-react)
* [Next.js](https://github.com/meech-ward/s3-get-put-and-delete/tree/master/next)

Check out those directories for specific examples. Here's the gist of what's going on though:

1. Images get POSTed to the server where they can be modified or validated or whatever, then uploaded from the server to an S3 bucket. 
2. To get the image from S3, the server generates a signed url so the client can GET the image from S3 directly and securely.
3. To delete the image from S3, the server sends a delete request to S3.

## Posting an image to the server

To post an image to the server, the client sends a `multipart/form-data` request to the server with the image data and any other data that the client wants to send.

**HTML:**
```html
<form action="/posts" method="POST" enctype="multipart/form-data">
   <input type="file" name="image" accept="image/*"/>
   <input type="text" name="caption" placeholder="Caption"/>
   <button type="submit">Submit</button>
</form>
```

**React/Next:**
```jsx
export default function NewPost() {  
  const [file, setFile] = useState()
  const [caption, setCaption] = useState("")

  const submit = async event => {
    event.preventDefault()

    const formData = new FormData();
    formData.append("image", file)
    formData.append("caption", caption)
    await axios.post("/api/posts", formData, { headers: {'Content-Type': 'multipart/form-data'}})
  }

  return (
     <form onSubmit={submit}>
       <input onChange={e => setFile(e.target.files[0])} type="file" accept="image/*"></input>
       <input value={caption} onChange={e => setCaption(e.target.value)} type="text" placeholder='Caption'></input>
       <button type="submit">Submit</button>
     </form>
  )
}
```

## Processing the image 

The server then accepts the image data using [multer](https://www.npmjs.com/package/multer) and keeps the image in memory so it can be easily modified and sent to S3. The app's in this example modify the image by resizing it using [sharp](https://www.npmjs.com/package/sharp). At all times the image is stored in memory as a buffer.

```js
import multer from 'multer'
import sharp from 'sharp'

const storage = multer.memoryStorage()
const upload = multer({ storage: storage })

app.post('/posts', upload.single('image'), async (req, res) => {
  const file = req.file 
  const caption = req.body.caption

  const fileBuffer = await sharp(file.buffer)
    .resize({ height: 1920, width: 1080, fit: "contain" })
    .toBuffer()

  // ...
})
```

## PUTing the image to S3

Next we need to send the image to S3. First S3 needs to be configured with the correct credentials.

```js
import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3"

import dotenv from 'dotenv'

dotenv.config()

const bucketName = process.env.AWS_BUCKET_NAME
const region = process.env.AWS_BUCKET_REGION
const accessKeyId = process.env.AWS_ACCESS_KEY
const secretAccessKey = process.env.AWS_SECRET_ACCESS_KEY

const s3Client = new S3Client({
  region,
  credentials: {
    accessKeyId,
    secretAccessKey
  }
})
```

Then the image buffer data can be sent to S3 using the `PutObjectCommand`. Since the images in S3 all need to have unique names, we can use the crypto library to generate a unique unguessable name.

```js
import crypto from 'crypto'

const generateFileName = (bytes = 32) => crypto.randomBytes(bytes).toString('hex')

app.post('/posts', upload.single('image'), async (req, res) => {
  const file = req.file 
  const caption = req.body.caption

  const fileBuffer = await sharp(file.buffer)
    .resize({ height: 1920, width: 1080, fit: "contain" })
    .toBuffer()

  // Configure the upload details to send to S3
  const fileName = generateFileName()
  const uploadParams = {
    Bucket: bucketName,
    Body: fileBuffer,
    Key: fileName,
    ContentType: file.mimetype
  }

  // Send the upload to S3
  await s3Client.send(new PutObjectCommand(uploadParams));

  // Save the image name to the database. Any other req.body data can be saved here too but we don't need any other image data.
  const post = await prisma.posts.create({
    data: {
      imageName,
      caption,
    }
  })

  res.send(post)
})
```

## Generating signed URL

Once the images are being successfully uploaded to S3, we need to generate a signed URL so the client can GET the image from S3. The database only stores the image name, so we generate a signed URL using the image name.

```js
import { GetObjectCommand } from "@aws-sdk/client-s3"
import { getSignedUrl } from "@aws-sdk/s3-request-presigner"

app.get("/", async (req, res) => {
  const posts = await prisma.posts.findMany({ orderBy: [{ created: 'desc' }] }) // Get all posts from the database

  for (let post of posts) { // For each post, generate a signed URL and save it to the post object
    post.imageUrl = await getSignedUrl(
      s3Client,
      GetObjectCommand({
        Bucket: bucketName,
        Key: imageName
      }),
      { expiresIn: 60 }// 60 seconds
    )
  }

  res.send(posts)
})
```

https://aws.amazon.com/blogs/developer/generate-presigned-url-modular-aws-sdk-javascript/


Then any client can GET the image from S3 using the signed URL in the `src` of an `img` tag.

## DELETEing the image from S3

If you want to delete the image from S3, you can use the `DeleteObjectCommand` passing in the image name, then delete the corresponding post from the database.

```js
app.delete("/api/posts/:id", async (req, res) => {
  const id = +req.params.id
  const post = await prisma.posts.findUnique({where: {id}}) 

  const deleteParams = {
    Bucket: bucketName,
    Key: post.imageName,
  }

  return s3Client.send(new DeleteObjectCommand(deleteParams))

  await prisma.posts.delete({where: {id}})
  res.send(post)
})
```
