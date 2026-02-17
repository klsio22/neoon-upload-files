import {
  S3Client,
  PutObjectCommand,
  DeleteObjectCommand,
  DeleteObjectsCommand,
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

export class S3PermissionError extends Error {
  constructor(action: string) {
    super(
      `AWS permission denied: s3:${action} on bucket "${bucketName}".\n` +
      `Add this permission to IAM user/role in AWS Console:\n` +
      `  Action: s3:ListBucket, s3:GetObject, s3:PutObject, s3:DeleteObject\n` +
      `  Resource: arn:aws:s3:::${bucketName} and arn:aws:s3:::${bucketName}/*`
    )
    this.name = "S3PermissionError"
  }
}

export async function listObjects(prefix: string = ""): Promise<S3Item[]> {
  if (!s3Client || !bucketName) {
    console.warn(
      "AWS credentials not configured. Cannot list objects. Mode: LOCAL_ONLY"
    )
    return []
  }

  const command = new ListObjectsV2Command({
    Bucket: bucketName,
    Prefix: prefix,
    Delimiter: "/",
  })

  let response
  try {
    response = await s3Client.send(command)
  } catch (error: any) {
    if (error?.Code === "AccessDenied" || error?.name === "AccessDenied") {
      throw new S3PermissionError("ListBucket")
    }
    console.error("Error listing objects:", error)
    throw error
  }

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

  // Add files (skip .placeholder files used for folder creation)
  if (response.Contents) {
    for (const object of response.Contents) {
      if (
        object.Key &&
        object.Key !== prefix &&
        !object.Key.endsWith("/.placeholder")
      ) {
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
    if (a.type !== b.type) {
      return a.type === "folder" ? -1 : 1
    }
    return a.name.localeCompare(b.name)
  })
}

export async function deleteObject(key: string): Promise<void> {
  if (!s3Client || !bucketName) {
    console.warn(
      "AWS credentials not configured. Cannot delete object. Mode: LOCAL_ONLY"
    )
    return
  }

  await s3Client.send(
    new DeleteObjectCommand({ Bucket: bucketName, Key: key })
  )
}

/**
 * Recursively delete all objects under a folder prefix (including the prefix itself).
 * Works by listing all objects without a delimiter and batch-deleting up to 1000 at a time.
 */
export async function deleteFolder(prefix: string): Promise<number> {
  if (!s3Client || !bucketName) {
    console.warn(
      "AWS credentials not configured. Cannot delete folder. Mode: LOCAL_ONLY"
    )
    return 0
  }

  let totalDeleted = 0
  let continuationToken: string | undefined

  do {
    const listCommand = new ListObjectsV2Command({
      Bucket: bucketName,
      Prefix: prefix,
      ContinuationToken: continuationToken,
    })

    const listResponse = await s3Client.send(listCommand)
    const objects = listResponse.Contents ?? []

    if (objects.length === 0) break

    const deleteCommand = new DeleteObjectsCommand({
      Bucket: bucketName,
      Delete: {
        Objects: objects.map((obj) => ({ Key: obj.Key! })),
        Quiet: true,
      },
    })

    const deleteResponse = await s3Client.send(deleteCommand)
    if (deleteResponse.Errors && deleteResponse.Errors.length > 0) {
      const firstError = deleteResponse.Errors[0]
      throw new Error(`Failed to delete "${firstError.Key}": ${firstError.Message}`)
    }

    totalDeleted += objects.length
    continuationToken = listResponse.IsTruncated ? listResponse.NextContinuationToken : undefined
  } while (continuationToken)

  return totalDeleted
}
