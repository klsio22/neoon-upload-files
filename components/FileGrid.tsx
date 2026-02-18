import React from "react"
import { FileItem, getFileIcon, formatFileSize } from "./types"

interface FileGridProps {
  items: FileItem[]
  loading: boolean
  onFolderClick: (path: string) => void
  onDownloadClick: (path: string, name: string) => void
  onDeleteClick: (path: string, isFolder: boolean) => void
}

export function FileGrid({
  items,
  loading,
  onFolderClick,
  onDownloadClick,
  onDeleteClick,
}: Readonly<FileGridProps>) {
  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin h-8 w-8 border-4 border-blue-600 border-t-transparent rounded-full"></div>
      </div>
    )
  }

  if (items.length === 0) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-500">No files or folders</p>
      </div>
    )
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
      {items.map((item) => (
        <div
          key={item.path}
          className="bg-white rounded-lg border border-gray-200 hover:shadow-lg transition overflow-hidden"
        >
          <div className="p-4">
            {/* Icon and Name */}
            {item.type === "folder" ? (
              <button
                type="button"
                className="flex items-center gap-3 mb-3 cursor-pointer group w-full text-left bg-transparent border-0 p-0"
                onClick={() => {
                  onFolderClick(
                    item.path.endsWith("/") ? item.path : item.path + "/"
                  )
                }}
              >
                <div className="text-2xl">•</div>
                <span className="font-medium text-gray-900 truncate group-hover:text-blue-600">
                  {item.name}
                </span>
              </button>
            ) : (
              <div className="flex items-center gap-3 mb-3 group">
                <div className="text-2xl">{getFileIcon(item.name)}</div>
                <span className="font-medium text-gray-900 truncate group-hover:text-blue-600">
                  {item.name}
                </span>
              </div>
            )}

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
                  onClick={() => onDownloadClick(item.path, item.name)}
                  className="flex-1 text-sm bg-blue-50 text-blue-600 py-1 rounded hover:bg-blue-100 transition"
                >
                  Download
                </button>
              )}
              {item.type === "folder" && (
                <button
                  onClick={() => onDownloadClick(item.path, item.name)}
                  className="flex-1 text-sm bg-blue-50 text-blue-600 py-1 rounded hover:bg-blue-100 transition"
                >
                  Download .zip
                </button>
              )}
              <button
                onClick={() => onDeleteClick(item.path, item.type === "folder")}
                className="flex-1 text-sm bg-red-50 text-red-600 py-1 rounded hover:bg-red-100 transition"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}
