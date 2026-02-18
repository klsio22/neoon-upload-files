"use server"

import fs from "fs"
import path from "path"
import { revalidatePath } from "next/cache"

// Pasta raiz para arquivos
const RESOURCES_DIR = path.resolve(process.cwd(), "public/resources")

// Garante que a pasta existe
if (!fs.existsSync(RESOURCES_DIR)) {
  fs.mkdirSync(RESOURCES_DIR, { recursive: true })
}

export interface FileItem {
  name: string
  path: string
  type: "file" | "folder"
  size?: number
  modified?: Date
}

/**
 * Lista arquivos em um diretório
 */
export async function listFiles(dir: string = ""): Promise<FileItem[]> {
  try {
    const fullPath = path.join(RESOURCES_DIR, dir)
    
    // Verifica se o diretório existe e é um diretório válido
    if (!fs.existsSync(fullPath)) {
      return []
    }

    const stat = fs.statSync(fullPath)
    if (!stat.isDirectory()) {
      return []
    }

    const entries = fs.readdirSync(fullPath, { withFileTypes: true })
    
    const items: FileItem[] = entries
      .map((entry) => {
        const entryPath = path.join(fullPath, entry.name)
        const entryStat = fs.statSync(entryPath)
        const relativePath = path.join(dir, entry.name).replace(/\\/g, "/")
        
        return {
          name: entry.name,
          path: relativePath,
          type: (entry.isDirectory() ? "folder" : "file") as "file" | "folder",
          size: entry.isFile() ? entryStat.size : undefined,
          modified: entryStat.mtime,
        }
      })
      .sort((a, b) => {
        // Pastas primeiro
        if (a.type !== b.type) {
          return a.type === "folder" ? -1 : 1
        }
        return a.name.localeCompare(b.name)
      })

    return items
  } catch (error) {
    console.error("Error listing files:", error)
    throw new Error("Failed to list files")
  }
}

/**
 * Upload de arquivo (salva diretamente no filesystem)
 */
export async function uploadFile(
  filename: string,
  content: Buffer,
  dir: string = ""
): Promise<{ success: boolean; message: string }> {
  try {
    const targetDir = path.join(RESOURCES_DIR, dir)
    
    // Cria o diretório se não existir
    if (!fs.existsSync(targetDir)) {
      fs.mkdirSync(targetDir, { recursive: true })
    }

    const filePath = path.join(targetDir, path.basename(filename))
    
    // Previne path traversal
    if (!filePath.startsWith(RESOURCES_DIR)) {
      throw new Error("Invalid file path")
    }

    fs.writeFileSync(filePath, content)
    revalidatePath("/")
    
    return { success: true, message: `File "${filename}" uploaded successfully` }
  } catch (error) {
    console.error("Error uploading file:", error)
    throw new Error(error instanceof Error ? error.message : "Failed to upload file")
  }
}

/**
 * Delete arquivo
 */
export async function deleteFile(
  filePath: string
): Promise<{ success: boolean; message: string }> {
  try {
    const fullPath = path.join(RESOURCES_DIR, filePath)
    
    // Verifica se o arquivo/pasta existe
    if (!fs.existsSync(fullPath)) {
      throw new Error("File not found")
    }

    // Previne path traversal
    if (!fullPath.startsWith(RESOURCES_DIR)) {
      throw new Error("Invalid file path")
    }

    const stat = fs.statSync(fullPath)
    
    if (stat.isDirectory()) {
      // Delete pasta recursivamente
      fs.rmSync(fullPath, { recursive: true, force: true })
      revalidatePath("/")
      return { success: true, message: "Folder deleted successfully" }
    } else {
      // Delete arquivo
      fs.unlinkSync(fullPath)
      revalidatePath("/")
      return { success: true, message: "File deleted successfully" }
    }
  } catch (error) {
    console.error("Error deleting file:", error)
    throw new Error(error instanceof Error ? error.message : "Failed to delete file")
  }
}

/**
 * Cria um diretório
 */
export async function createFolder(
  folderName: string,
  dir: string = ""
): Promise<{ success: boolean; message: string }> {
  try {
    const targetDir = path.join(RESOURCES_DIR, dir)
    const newFolderPath = path.join(targetDir, path.basename(folderName))
    
    // Previne path traversal
    if (!newFolderPath.startsWith(RESOURCES_DIR)) {
      throw new Error("Invalid folder path")
    }

    if (fs.existsSync(newFolderPath)) {
      throw new Error("Folder already exists")
    }

    fs.mkdirSync(newFolderPath, { recursive: true })
    revalidatePath("/")
    
    return { success: true, message: `Folder "${folderName}" created successfully` }
  } catch (error) {
    console.error("Error creating folder:", error)
    throw new Error(error instanceof Error ? error.message : "Failed to create folder")
  }
}

/**
 * Download arquivo como Buffer
 */
export async function downloadFile(filePath: string): Promise<Buffer> {
  try {
    const fullPath = path.join(RESOURCES_DIR, filePath)
    
    // Previne path traversal
    if (!fullPath.startsWith(RESOURCES_DIR)) {
      throw new Error("Invalid file path")
    }

    if (!fs.existsSync(fullPath)) {
      throw new Error("File not found")
    }

    const stat = fs.statSync(fullPath)
    if (!stat.isFile()) {
      throw new Error("Not a file")
    }

    return fs.readFileSync(fullPath)
  } catch (error) {
    console.error("Error downloading file:", error)
    throw new Error(error instanceof Error ? error.message : "Failed to download file")
  }
}

/**
 * Lê conteúdo de arquivo de texto
 */
export async function readTextFile(filePath: string): Promise<string> {
  try {
    const fullPath = path.join(RESOURCES_DIR, filePath)
    
    // Previne path traversal
    if (!fullPath.startsWith(RESOURCES_DIR)) {
      throw new Error("Invalid file path")
    }

    if (!fs.existsSync(fullPath)) {
      throw new Error("File not found")
    }

    return fs.readFileSync(fullPath, "utf-8")
  } catch (error) {
    console.error("Error reading file:", error)
    throw new Error(error instanceof Error ? error.message : "Failed to read file")
  }
}
