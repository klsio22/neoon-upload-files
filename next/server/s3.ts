import {
  S3Client,
  PutObjectCommand,
  DeleteObjectCommand,
  GetObjectCommand,
} from "@aws-sdk/client-s3"
import { getSignedUrl } from "@aws-sdk/s3-request-presigner"
import dotenv from "dotenv"

dotenv.config()

const bucketName = process.env.AWS_BUCKET_NAME
const region = process.env.AWS_BUCKET_REGION
const accessKeyId = process.env.AWS_ACCESS_KEY
const secretAccessKey = process.env.AWS_SECRET_ACCESS_KEY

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

export async function deleteFile(fileName: string): Promise<void> {
  if (!s3Client || !bucketName) {
    console.warn(
      "AWS credentials not configured. Delete from S3 skipped. Mode: LOCAL_ONLY"
    )
    return
  }

  const deleteParams = {
    Bucket: bucketName,
    Key: fileName,
  }

  await s3Client.send(new DeleteObjectCommand(deleteParams))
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
  const seconds = 60
  const url = await getSignedUrl(s3Client, command, { expiresIn: seconds })

  return url
}
