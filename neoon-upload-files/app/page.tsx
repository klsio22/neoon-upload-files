"use client"

import React, { useState, useEffect } from "react"
import { Header } from "@/components/Header"
import { BreadcrumbNav } from "@/components/BreadcrumbNav"
import { CreateFolderForm } from "@/components/CreateFolderForm"
import { UploadProgress } from "@/components/UploadProgress"
import { MessageAlert } from "@/components/MessageAlert"
import { ConfirmModal } from "@/components/ConfirmModal"
import { DropZone, type DropZoneResult } from "@/components/DropZone"
import { FileGrid } from "@/components/FileGrid"
import type { FileItem } from "@/components/types"

export default function FileManager() {
  const [currentPath, setCurrentPath] = useState("")
  const [items, setItems] = useState<FileItem[]>([])
  const [loading, setLoading] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [downloading, setDownloading] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const [showCreateFolder, setShowCreateFolder] = useState(false)
  const [newFolderName, setNewFolderName] = useState("")
  const [uploadProgress, setUploadProgress] = useState<number | null>(null)
  const [confirmModal, setConfirmModal] = useState<{ open: boolean; path: string; isFolder: boolean }>({
    open: false,
    path: "",
    isFolder: false,
  })

  useEffect(() => {
    loadItems()
    // eslint-disable-next-line react-hooks/exhaustive-deps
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

  const handleUpload = async ({ files, filePaths }: DropZoneResult) => {
    if (files.length === 0) return

    try {
      setUploading(true)
      setError(null)
      setUploadProgress(0)

      const formData = new FormData()

      for (const file of files) {
        formData.append("file", file)
      }

      formData.append("filePaths", JSON.stringify(filePaths))
      formData.append("dir", currentPath)
      setMessage(`📤 Enviando ${files.length} arquivo(s)...`)

      const response = await fetch(`/api/upload`, { method: "POST", body: formData })

      if (!response.ok) {
        const data = await response.json()
        throw new Error(data.details || data.error || "Upload failed")
      }

      const result = await response.json()
      setMessage(`✅ ${result.uploadedCount} arquivo(s) enviado(s) com sucesso!`)
      setUploadProgress(100)
      await loadItems()
      setTimeout(() => setUploadProgress(null), 1500)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed")
      setUploadProgress(null)
    } finally {
      setUploading(false)
    }
  }

  const handleDelete = (filePath: string, isFolder: boolean) => {
    setConfirmModal({
      open: true,
      path: filePath,
      isFolder,
    })
  }

  const handleConfirmDelete = async () => {
    const { path: filePath } = confirmModal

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
      setConfirmModal({ open: false, path: "", isFolder: false })
      await loadItems()
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete")
      setConfirmModal({ open: false, path: "", isFolder: false })
    }
  }

  const handleCancelDelete = () => {
    setConfirmModal({ open: false, path: "", isFolder: false })
  }

  const handleDownload = async (filePath: string, name: string) => {
    try {
      setDownloading(name)
      setError(null)
      const response = await fetch(`/api/download?path=${encodeURIComponent(filePath)}`)

      if (!response.ok) {
        const data = await response.json()
        throw new Error(data.error || "Failed to download")
      }

      const blob = await response.blob()
      const url = globalThis.URL.createObjectURL(blob)
      const a = document.createElement("a")
      a.href = url
      a.download = name.endsWith(".zip") ? name : `${name}.zip`
      document.body.appendChild(a)
      a.click()
      globalThis.URL.revokeObjectURL(url)
      a.remove()
      setMessage(`📦 Download de "${name}" concluído!`)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to download")
    } finally {
      setDownloading(null)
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
        body: JSON.stringify({ action: "createFolder", dir: currentPath, folderName: newFolderName }),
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
    <div className="min-h-screen bg-base-200">
      <Header
        onCreateFolderToggle={() => setShowCreateFolder(!showCreateFolder)}
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col gap-4">
        <CreateFolderForm
          isOpen={showCreateFolder}
          folderName={newFolderName}
          onFolderNameChange={setNewFolderName}
          onCreateClick={handleCreateFolder}
          onCancelClick={() => { setShowCreateFolder(false); setNewFolderName("") }}
        />

        <DropZone isUploading={uploading} onUpload={handleUpload} />

        <UploadProgress progress={uploadProgress} />

        {downloading && (
          <div className="fixed right-4 bottom-4 z-50 w-80 max-w-full">
            <div className="card bg-base-100 shadow p-4">
              <div className="flex items-center gap-3">
                <span className="loading loading-spinner loading-md text-info" />
                <div className="flex-1">
                  <p className="text-sm font-semibold text-white">Gerando download...</p>
                  <p className="text-xs text-gray-500 truncate">{downloading}</p>
                </div>
              </div>
            </div>
          </div>
        )}

        <BreadcrumbNav breadcrumbs={getBreadcrumbs()} onNavigate={(path) => setCurrentPath(path)} />

        <MessageAlert type="error" message={error} onClose={() => setError(null)} />
        <MessageAlert type="success" message={message} onClose={() => setMessage(null)} />

        <FileGrid
          items={items}
          loading={loading}
          onFolderClick={(path) => setCurrentPath(path)}
          onDownloadClick={handleDownload}
          onDeleteClick={handleDelete}
        />
      </div>

      <ConfirmModal
        isOpen={confirmModal.open}
        title="Confirmar Exclusão"
        message={`Delete this ${confirmModal.isFolder ? "folder and all its contents" : "file"}?`}
        onConfirm={handleConfirmDelete}
        onCancel={handleCancelDelete}
        confirmText="Delete"
        cancelText="Cancel"
        isDangerous
      />
    </div>
  )
}
