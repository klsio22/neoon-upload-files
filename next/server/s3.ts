import {
  S3Client,
  PutObjectCommand,
  DeleteObjectCommand,
  GetObjectCommand,
  ListObjectsV2Command,
} from "@aws-sdk/client-s3"
import { getSignedUrl } from "@aws-sdk/s3-request-presigner"
import dotenv from "dotenv"

dotenv.config()

const bucketName = process.env.AWS_BUCKET_NAME
const region = process.env.AWS_BUCKET_REGION
const accessKeyId = process.env.AWS_ACCESS_KEY
const secretAccessKey = process.env.AWS_SECRET_ACCESS_KEY
export const defaultPrefix = process.env.AWS_DEFAULT_PREFIX || ""

// Check if AWS credentials are available
const hasAwsCredentials: boolean =
  !!(bucketName && region && accessKeyId && secretAccessKey)

let s3Client: S3Client | null = null

if (hasAwsCredentials) {
  s3Client = new S3Client({
    region: region!,
    credentials: {
      accessKeyId: accessKeyId!,
      secretAccessKey: secretAccessKey!,
    },
  })
}

export interface S3Item {
  name: string
  key: string
  type: "file" | "folder"
  size?: number
  lastModified?: Date
  mimeType?: string
}

export const isAwsConfigured = (): boolean => {
  return hasAwsCredentials
}

export async function uploadFile(
  fileBuffer: Buffer,
  fileName: string,
  mimetype: string
): Promise<void> {
  if (!s3Client || !bucketName) {
    console.warn(
      "AWS credentials not configured. Upload to S3 skipped. Mode: LOCAL_ONLY"
    )
    return
  }

  const uploadParams = {
    Bucket: bucketName,
    Body: fileBuffer,
    Key: fileName,
    ContentType: mimetype,
  }

  await s3Client.send(new PutObjectCommand(uploadParams))
}

export async function getObjectSignedUrl(key: string): Promise<string | null> {
  if (!s3Client || !bucketName) {
    console.warn(
      "AWS credentials not configured. Cannot generate signed URL. Mode: LOCAL_ONLY"
    )
    return null
  }

  const params = {
    Bucket: bucketName,
    Key: key,
  }

  const command = new GetObjectCommand(params)
  const seconds = 60 * 60 * 24 // 24 hours
  const url = await getSignedUrl(s3Client, command, { expiresIn: seconds })

  return url
}

export async function listObjects(prefix: string = ""): Promise<S3Item[]> {
  if (!s3Client || !bucketName) {
    console.warn(
      "AWS credentials not configured. Cannot list objects. Mode: LOCAL_ONLY"
    )
    return []
  }

  try {
    const command = new ListObjectsV2Command({
      Bucket: bucketName,
      Prefix: prefix,
      Delimiter: "/",
    })

    const response = await s3Client.send(command)
    const items: S3Item[] = []

    // Add folders (common prefixes)
    if (response.CommonPrefixes) {
      for (const commonPrefix of response.CommonPrefixes) {
        if (commonPrefix.Prefix) {
          const folderName = commonPrefix.Prefix.slice(
            prefix.length
          ).replace(/\/$/, "")
          if (folderName) {
            items.push({
              name: folderName,
              key: commonPrefix.Prefix,
              type: "folder",
            })
          }
        }
      }
    }

    // Add files
    if (response.Contents) {
      for (const object of response.Contents) {
        if (object.Key && object.Key !== prefix) {
          const fileName = object.Key.slice(prefix.length)
          items.push({
            name: fileName,
            key: object.Key,
            type: "file",
            size: object.Size,
            lastModified: object.LastModified,
          })
        }
      }
    }

    return items.sort((a, b) => {
      // Folders first, then files
      if (a.type !== b.type) {
        return a.type === "folder" ? -1 : 1
      }
      return a.name.localeCompare(b.name)
    })
  } catch (error) {
    console.error("Error listing objects:", error)
    return []
  }
}

export async function deleteObject(key: string): Promise<boolean> {
  if (!s3Client || !bucketName) {
    console.warn(
      "AWS credentials not configured. Cannot delete object. Mode: LOCAL_ONLY"
    )
    return false
  }

  try {
    const deleteParams = {
      Bucket: bucketName,
      Key: key,
    }

    await s3Client.send(new DeleteObjectCommand(deleteParams))
    return true
  } catch (error) {
    console.error("Error deleting object:", error)
    return false
  }
}
