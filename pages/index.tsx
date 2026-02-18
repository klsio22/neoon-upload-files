"use client"

import React, { useState, ChangeEvent, useEffect } from "react"

import { Header } from "../components/S3Explorer/Header"
import { BreadcrumbNav } from "../components/S3Explorer/BreadcrumbNav"
import { CreateFolderForm } from "../components/S3Explorer/CreateFolderForm"
import { UploadProgress } from "../components/S3Explorer/UploadProgress"
import { MessageAlert } from "../components/S3Explorer/MessageAlert"
import { FileGrid } from "../components/S3Explorer/FileGrid"
import type { FileItem } from "../components/S3Explorer/types"

export default function FileManager() {
  const [currentPath, setCurrentPath] = useState("")
  const [items, setItems] = useState<FileItem[]>([])
  const [loading, setLoading] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const [showCreateFolder, setShowCreateFolder] = useState(false)
  const [newFolderName, setNewFolderName] = useState("")
  const [uploadProgress, setUploadProgress] = useState<number | null>(null)

  // Load items when path changes
  useEffect(() => {
    loadItems()
  }, [currentPath])

  const loadItems = async () => {
    try {
      setLoading(true)
      setError(null)
      const response = await fetch(`/api/manager?dir=${encodeURIComponent(currentPath)}`)
      if (!response.ok) {
        const data = await response.json()
        throw new Error(data.error || "Failed to load files")
      }
      const data = await response.json()
      setItems(data.items)
    } catch (err) {
      console.error("Error loading items:", err)
      setError(err instanceof Error ? err.message : "Failed to load files")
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

      for (let i = 0; i < files.length; i++) {
        const file = files[i]
        const formData = new FormData()
        formData.append("file", file)

        const response = await fetch(`/api/upload?dir=${encodeURIComponent(currentPath)}`, {
          method: "POST",
          body: formData,
        })

        if (!response.ok) {
          const data = await response.json()
          throw new Error(data.error || "Upload failed")
        }

        setMessage(`✅ ${file.name} enviado!`)
        setUploadProgress(Math.round(((i + 1) / files.length) * 100))
      }

      setUploadProgress(100)
      await loadItems()
      event.target.value = ""

      setTimeout(() => setUploadProgress(null), 1500)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed")
      setUploadProgress(null)
    } finally {
      setUploading(false)
    }
  }

  const handleFolderUpload = async (event: ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files
    if (!files || files.length === 0) return

    try {
      setUploading(true)
      setError(null)
      setUploadProgress(0)

      const fileArray = Array.from(files)

      for (let i = 0; i < fileArray.length; i++) {
        const file = fileArray[i]
        const relativePath = (file as any).webkitRelativePath || file.name
        const pathParts = relativePath.split("/")
        const filePathInFolder = pathParts.slice(1).join("/")

        if (!filePathInFolder) continue

        const folderPath = currentPath + (filePathInFolder.substring(0, filePathInFolder.lastIndexOf("/") + 1) || "")
        const formData = new FormData()
        formData.append("file", file)

        const response = await fetch(`/api/upload?dir=${encodeURIComponent(folderPath)}`, {
          method: "POST",
          body: formData,
        })

        if (!response.ok) {
          const data = await response.json()
          throw new Error(data.error || "Upload failed")
        }

        setMessage(`✅ ${filePathInFolder} enviado!`)
        setUploadProgress(Math.round(((i + 1) / fileArray.length) * 100))
      }

      setUploadProgress(100)
      await loadItems()
      event.target.value = ""

      setTimeout(() => setUploadProgress(null), 1500)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed")
      setUploadProgress(null)
    } finally {
      setUploading(false)
    }
  }

  const handleDelete = async (filePath: string, isFolder: boolean) => {
    if (
      !confirm(
        `Delete this ${isFolder ? "folder and all its contents" : "file"}?`
      )
    )
      return

    try {
      const response = await fetch(`/api/manager?path=${encodeURIComponent(filePath)}`, {
        method: "DELETE",
      })

      if (!response.ok) {
        const data = await response.json()
        throw new Error(data.error || "Failed to delete")
      }

      const data = await response.json()
      setMessage(data.message)
      await loadItems()
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete")
    }
  }

  const handleDownload = async (filePath: string, name: string) => {
    try {
      const response = await fetch(`/api/download?path=${encodeURIComponent(filePath)}`)

      if (!response.ok) {
        const data = await response.json()
        throw new Error(data.error || "Failed to download")
      }

      const blob = await response.blob()
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement("a")
      a.href = url
      a.download = name
      document.body.appendChild(a)
      a.click()
      window.URL.revokeObjectURL(url)
      document.body.removeChild(a)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to download")
    }
  }

  const handleCreateFolder = async () => {
    if (!newFolderName.trim()) {
      setError("Folder name cannot be empty")
      return
    }

    try {
      setError(null)
      const response = await fetch("/api/manager", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "createFolder",
          dir: currentPath,
          folderName: newFolderName,
        }),
      })

      if (!response.ok) {
        const data = await response.json()
        throw new Error(data.error || "Failed to create folder")
      }

      const data = await response.json()
      setMessage(data.message)
      setNewFolderName("")
      setShowCreateFolder(false)
      await loadItems()
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create folder")
    }
  }

  const getBreadcrumbs = () => {
    const parts = currentPath.split("/").filter(Boolean)
    return [
      { name: "Root", prefix: "" },
      ...parts.map((part, i) => ({
        name: part,
        prefix: parts.slice(0, i + 1).join("/") + "/",
      })),
    ]
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Header
        onCreateFolderToggle={() => setShowCreateFolder(!showCreateFolder)}
        onFileSelect={handleFileUpload}
        onFolderSelect={handleFolderUpload}
        isUploading={uploading}
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
        <CreateFolderForm
          isOpen={showCreateFolder}
          folderName={newFolderName}
          onFolderNameChange={setNewFolderName}
          onCreateClick={handleCreateFolder}
          onCancelClick={() => {
            setShowCreateFolder(false)
            setNewFolderName("")
          }}
        />

        <UploadProgress progress={uploadProgress} />

        <BreadcrumbNav
          breadcrumbs={getBreadcrumbs()}
          onNavigate={(path) => setCurrentPath(path)}
        />
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <MessageAlert
          type="error"
          message={error}
          onClose={() => setError(null)}
        />
        <MessageAlert
          type="success"
          message={message}
          onClose={() => setMessage(null)}
        />

        <FileGrid
          items={items}
          loading={loading}
          onFolderClick={(path) => setCurrentPath(path)}
          onDownloadClick={handleDownload}
          onDeleteClick={handleDelete}
        />
      </div>
    </div>
  )
}
