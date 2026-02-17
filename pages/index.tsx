"use client"

import React, { useState, ChangeEvent, useEffect } from "react"
import axios, { AxiosError } from "axios"
import { GetServerSideProps } from "next"

interface S3Item {
  name: string
  key: string
  type: "file" | "folder"
  size?: number
  lastModified?: Date
}

interface UploadResponse {
  success: boolean
  fileName?: string
  originalName?: string
}

const FILE_ICONS: Record<string, string> = {
  // Images
  jpg: "🖼️", jpeg: "🖼️", png: "🖼️", gif: "🖼️", webp: "🖼️", svg: "🖼️",
  // Documents
  pdf: "📕", doc: "📝", docx: "📝", txt: "📄", md: "📄",
  // Code
  lua: "📜", js: "📜", ts: "📜", json: "📋", sql: "🗄️", xml: "📋",
  // Archives
  zip: "📦", rar: "📦", tar: "📦", gz: "📦",
  // Media
  mp4: "🎬", mp3: "🎵", wav: "🎵",
}

function getFileIcon(name: string): string {
  const ext = name.split(".").pop()?.toLowerCase() ?? ""
  return FILE_ICONS[ext] ?? "📄"
}

interface S3ExplorerProps {
  defaultPrefix: string
}

export default function S3Explorer({ defaultPrefix }: S3ExplorerProps) {
  const [currentPrefix, setCurrentPrefix] = useState(defaultPrefix)
  const [items, setItems] = useState<S3Item[]>([])
  const [loading, setLoading] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const [showCreateFolder, setShowCreateFolder] = useState(false)
  const [newFolderName, setNewFolderName] = useState("")
  const [rootPrefix] = useState(defaultPrefix)
  const [uploadProgress, setUploadProgress] = useState<number | null>(null)

  // Load items when prefix changes
  useEffect(() => {
    loadItems()
  }, [currentPrefix])

  const loadItems = async () => {
    try {
      setLoading(true)
      setError(null)
      const response = await axios.get("/api/files", {
        params: { prefix: currentPrefix },
      })
      setItems(response.data.items)
    } catch (err) {
      const axiosError = err as AxiosError<any>
      const data = axiosError.response?.data
      if (data?.error === "permission_denied") {
        setError(data.message)
      } else {
        console.error("Error loading items:", err)
        setError("Falha ao listar os arquivos do bucket.")
      }
    } finally {
      setLoading(false)
    }
  }

  const handleFileUpload = async (event: ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files
    if (!files || files.length === 0) return

    try {
      setUploading(true)
      setError(null)
      setUploadProgress(0)

      // Upload files sequentially
      for (let i = 0; i < files.length; i++) {
        const file = files[i]
        const formData = new FormData()
        formData.append("file", file)

        await axios.post<UploadResponse>("/api/upload", formData, {
          params: { prefix: currentPrefix },
          headers: { "Content-Type": "multipart/form-data" },
          onUploadProgress: (progressEvent) => {
            const total = progressEvent.total ?? progressEvent.loaded
            const fileProgress = Math.round((progressEvent.loaded / total) * 100)
            // Scale progress across all files
            const overallProgress = Math.round(
              ((i / files.length) * 100) + (fileProgress / files.length)
            )
            setUploadProgress(overallProgress)
          },
        })

        setMessage(`✅ ${file.name} enviado!`)
      }

      setUploadProgress(100)
      await loadItems()
      event.target.value = ""

      setTimeout(() => setUploadProgress(null), 1500)
    } catch (err) {
      const axiosError = err as AxiosError<any>
      setError(axiosError.response?.data?.details || "Upload failed")
      setUploadProgress(null)
    } finally {
      setUploading(false)
    }
  }

  const handleDelete = async (key: string, isFolder: boolean) => {
    if (!confirm(`Delete this ${isFolder ? "folder and all its contents" : "file"}?`)) return

    try {
      const response = await axios.delete("/api/files", { params: { key } })
      setMessage(response.data?.message || "Deleted successfully")
      await loadItems()
    } catch (err) {
      const axiosError = err as AxiosError<any>
      setError(axiosError.response?.data?.error || "Failed to delete")
    }
  }

  const handleDownload = async (key: string, name: string) => {
    try {
      const response = await axios.get("/api/files", { params: { key } })
      if (response.data.url) {
        window.open(response.data.url, "_blank")
      }
    } catch (err) {
      setError("Failed to download")
    }
  }

  const handleCreateFolder = async () => {
    if (!newFolderName.trim()) {
      setError("Folder name cannot be empty")
      return
    }

    try {
      setError(null)
      await axios.post("/api/files", {
        action: "createFolder",
        prefix: currentPrefix,
        folderName: newFolderName,
      })
      setMessage(`✅ Folder "${newFolderName}" created`)
      setNewFolderName("")
      setShowCreateFolder(false)
      await loadItems()
    } catch (err) {
      const axiosError = err as AxiosError<any>
      setError(axiosError.response?.data?.error || "Failed to create folder")
    }
  }

  const navigateToFolder = (folderKey: string) => {
    setCurrentPrefix(folderKey)
  }

  const navigateToParent = () => {
    // Prevent navigating above root prefix
    if (currentPrefix === rootPrefix) return

    const parts = currentPrefix.split("/").filter(Boolean)
    if (parts.length > 0) {
      parts.pop()
      const newPrefix =
        parts.length > 0 ? parts.join("/") + "/" : rootPrefix
      setCurrentPrefix(newPrefix)
    }
  }

  const getBreadcrumbs = () => {
    // Get the relative path from root prefix
    const relativePath = currentPrefix
      .substring(rootPrefix.length)
      .split("/")
      .filter(Boolean)

    return [
      { name: "Root", prefix: rootPrefix },
      ...relativePath.map((part, i) => ({
        name: part,
        prefix: rootPrefix + relativePath.slice(0, i + 1).join("/") + "/",
      })),
    ]
  }

  const formatFileSize = (bytes?: number) => {
    if (!bytes) return "-"
    if (bytes < 1024) return bytes + " B"
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB"
    return (bytes / (1024 * 1024)).toFixed(1) + " MB"
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between mb-4">
            <h1 className="text-2xl font-bold text-gray-900">S3 Explorer</h1>
            <div className="flex gap-2">
              <button
                onClick={() => setShowCreateFolder(!showCreateFolder)}
                className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition"
              >
                📁 New Folder
              </button>
              <label className={`bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition cursor-pointer ${uploading ? "opacity-60 cursor-not-allowed" : ""}`}>
                📤 {uploading ? "Enviando..." : "Upload"}
                <input
                  type="file"
                  onChange={handleFileUpload}
                  disabled={uploading}
                  multiple
                  className="hidden"
                />
              </label>
            </div>
          </div>

          {/* Create Folder Form */}
          {showCreateFolder && (
            <div className="mb-4 p-4 bg-gray-50 border border-gray-200 rounded-lg">
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newFolderName}
                  onChange={(e) => setNewFolderName(e.target.value)}
                  onKeyPress={(e) => {
                    if (e.key === "Enter") handleCreateFolder()
                  }}
                  placeholder="Folder name..."
                  className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-600"
                  autoFocus
                />
                <button
                  onClick={handleCreateFolder}
                  className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition"
                >
                  Create
                </button>
                <button
                  onClick={() => {
                    setShowCreateFolder(false)
                    setNewFolderName("")
                  }}
                  className="bg-gray-400 text-white px-4 py-2 rounded-lg hover:bg-gray-500 transition"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}

          {/* Upload Progress Bar */}
          {uploadProgress !== null && (
            <div className="mb-4">
              <div className="flex justify-between text-xs text-gray-600 mb-1">
                <span>Enviando arquivo...</span>
                <span>{uploadProgress}%</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div
                  className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                  style={{ width: `${uploadProgress}%` }}
                />
              </div>
            </div>
          )}

          {/* Breadcrumbs */}
          <div className="flex items-center gap-2 text-sm">
            {getBreadcrumbs().map((crumb, i) => (
              <React.Fragment key={i}>
                {i > 0 && <span className="text-gray-400">/</span>}
                <button
                  onClick={() => setCurrentPrefix(crumb.prefix)}
                  className="text-blue-600 hover:text-blue-700 hover:underline"
                >
                  {crumb.name}
                </button>
              </React.Fragment>
            ))}
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Messages */}
        {error && (
          <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-lg text-red-700">
            <div className="flex justify-between items-start">
              <pre className="text-sm whitespace-pre-wrap font-mono break-all flex-1">{error}</pre>
              <button
                onClick={() => setError(null)}
                className="ml-4 text-xl leading-none flex-shrink-0"
              >
                ✕
              </button>
            </div>
          </div>
        )}
        {message && (
          <div className="mb-4 p-4 bg-green-50 border border-green-200 rounded-lg text-green-700">
            {message}
            <button
              onClick={() => setMessage(null)}
              className="float-right text-xl"
            >
              ✕
            </button>
          </div>
        )}

        {/* Loading State */}
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="animate-spin h-8 w-8 border-4 border-blue-600 border-t-transparent rounded-full"></div>
          </div>
        ) : items.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-gray-500">No files or folders</p>
          </div>
        ) : (
          /* File/Folder Grid */
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {items.map((item) => (
              <div
                key={item.key}
                className="bg-white rounded-lg border border-gray-200 hover:shadow-lg transition overflow-hidden"
              >
                <div className="p-4">
                  {/* Icon and Name */}
                  <div
                    className="flex items-center gap-3 mb-3 cursor-pointer group"
                    onClick={() => {
                      if (item.type === "folder") {
                        navigateToFolder(item.key)
                      }
                    }}
                  >
                    <div className="text-2xl">
                      {item.type === "folder" ? "📁" : getFileIcon(item.name)}
                    </div>
                    <span className="font-medium text-gray-900 truncate group-hover:text-blue-600">
                      {item.name}
                    </span>
                  </div>

                  {/* File Info */}
                  {item.type === "file" && (
                    <div className="text-xs text-gray-500 mb-3">
                      {formatFileSize(item.size)}
                    </div>
                  )}

                  {/* Actions */}
                  <div className="flex gap-2">
                    {item.type === "file" && (
                      <button
                        onClick={() => handleDownload(item.key, item.name)}
                        className="flex-1 text-sm bg-blue-50 text-blue-600 py-1 rounded hover:bg-blue-100 transition"
                      >
                        Download
                      </button>
                    )}
                    <button
                      onClick={() => handleDelete(item.key, item.type === "folder")}
                      className="flex-1 text-sm bg-red-50 text-red-600 py-1 rounded hover:bg-red-100 transition"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

export const getServerSideProps: GetServerSideProps<
  S3ExplorerProps
> = async () => {
  // Import server-side only
  const { defaultPrefix } = await import("../server/s3")

  return {
    props: {
      defaultPrefix,
    },
  }
}
