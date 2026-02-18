"use client"

import React, { useState, ChangeEvent, useEffect } from "react"
import axios, { AxiosError } from "axios"
import { GetServerSideProps } from "next"

import { Header } from "../components/S3Explorer/Header"
import { BreadcrumbNav } from "../components/S3Explorer/BreadcrumbNav"
import { CreateFolderForm } from "../components/S3Explorer/CreateFolderForm"
import { UploadProgress } from "../components/S3Explorer/UploadProgress"
import { MessageAlert } from "../components/S3Explorer/MessageAlert"
import { FileGrid } from "../components/S3Explorer/FileGrid"
import { S3Item, UploadResponse } from "../components/S3Explorer/types"

interface S3ExplorerProps {
  defaultPrefix: string
}

export default function S3Explorer({ defaultPrefix }: Readonly<S3ExplorerProps>) {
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
        // Use webkitRelativePath to preserve folder structure
        const relativePath = (file as any).webkitRelativePath || file.name
        // Remove the root folder name from the path
        const pathParts = relativePath.split("/")
        const filePathInFolder = pathParts.slice(1).join("/")

        if (!filePathInFolder) continue // Skip folder entries

        const formData = new FormData()
        formData.append("file", file)

        await axios.post<UploadResponse>("/api/upload", formData, {
          params: { prefix: currentPrefix + filePathInFolder.substring(0, filePathInFolder.lastIndexOf("/") + 1) || currentPrefix },
          headers: { "Content-Type": "multipart/form-data" },
          onUploadProgress: (progressEvent) => {
            const total = progressEvent.total ?? progressEvent.loaded
            const fileProgress = Math.round((progressEvent.loaded / total) * 100)
            const overallProgress = Math.round(
              ((i / fileArray.length) * 100) + (fileProgress / fileArray.length)
            )
            setUploadProgress(overallProgress)
          },
        })

        setMessage(`✅ ${filePathInFolder} enviado!`)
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

  const getBreadcrumbs = () => {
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
          onNavigate={setCurrentPrefix}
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
          onFolderClick={setCurrentPrefix}
          onDownloadClick={handleDownload}
          onDeleteClick={handleDelete}
        />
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
