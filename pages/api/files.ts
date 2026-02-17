import { NextApiRequest, NextApiResponse } from "next"
import { listObjects, deleteObject, deleteFolder, getObjectSignedUrl, isAwsConfigured, uploadFile } from "../../server/s3"

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (!isAwsConfigured()) {
    return res.status(503).json({
      error: "AWS S3 is not configured",
      message: "Set AWS credentials in environment variables",
    })
  }

  const { method } = req

  switch (method) {
    case "GET":
      return handleGet(req, res)
    case "DELETE":
      return handleDelete(req, res)
    case "POST":
      return handlePost(req, res)
    default:
      return res.status(405).json({ error: "Method not allowed" })
  }
}

async function handleGet(req: NextApiRequest, res: NextApiResponse) {
  const { prefix = "", key } = req.query

  // If key is provided, generate signed URL for download
  if (key) {
    try {
      const signedUrl = await getObjectSignedUrl(key as string)
      if (signedUrl) {
        return res.status(200).json({ url: signedUrl })
      }
      return res.status(500).json({ error: "Could not generate download URL" })
    } catch (error: any) {
      if (error?.name === "S3PermissionError") {
        return res.status(403).json({ error: "permission_denied", message: error.message })
      }
      return res.status(500).json({ error: "Could not generate download URL" })
    }
  }

  // Otherwise, list objects at prefix
  try {
    const items = await listObjects(prefix as string)
    return res.status(200).json({ items })
  } catch (error: any) {
    if (error?.name === "S3PermissionError") {
      return res.status(403).json({ error: "permission_denied", message: error.message })
    }
    console.error("List error:", error)
    return res.status(500).json({ error: "Failed to list bucket contents" })
  }
}

async function handleDelete(req: NextApiRequest, res: NextApiResponse) {
  const { key } = req.query

  if (!key || typeof key !== "string") {
    return res.status(400).json({ error: "Missing or invalid key parameter" })
  }

  try {
    if (key.endsWith("/")) {
      // Folder: recursively delete all objects under the prefix
      const count = await deleteFolder(key)
      return res.status(200).json({ message: `Folder deleted (${count} objects removed)` })
    } else {
      // Single file
      await deleteObject(key)
      return res.status(200).json({ message: "File deleted successfully" })
    }
  } catch (error: any) {
    console.error("Delete error:", error)
    return res.status(500).json({ error: error?.message || "Failed to delete" })
  }
}

async function handlePost(req: NextApiRequest, res: NextApiResponse) {
  const { action } = req.body

  if (action === "createFolder") {
    const { prefix, folderName } = req.body

    if (!prefix || !folderName) {
      return res.status(400).json({ error: "Missing prefix or folderName" })
    }

    // Create a folder by uploading an empty object with / at the end
    const folderKey = prefix + folderName + "/.placeholder"

    try {
      await uploadFile(Buffer.from(""), folderKey, "text/plain")
      return res.status(201).json({ message: "Folder created successfully" })
    } catch (error) {
      console.error("Error creating folder:", error)
      return res.status(500).json({ error: "Failed to create folder" })
    }
  }

  return res.status(400).json({ error: "Unknown action" })
}
