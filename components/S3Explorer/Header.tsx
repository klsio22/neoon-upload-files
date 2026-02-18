import React, { ChangeEvent } from "react"

interface HeaderProps {
  onCreateFolderToggle: () => void
  onFileSelect: (event: ChangeEvent<HTMLInputElement>) => void
  onFolderSelect: (event: ChangeEvent<HTMLInputElement>) => void
  isUploading: boolean
}

export function Header({
  onCreateFolderToggle,
  onFileSelect,
  onFolderSelect,
  isUploading,
}: HeaderProps) {
  return (
    <div className="bg-white border-b border-gray-200 sticky top-0 z-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
        <div className="flex items-center justify-between mb-4">
          <h1 className="text-2xl font-bold text-gray-900">S3 Explorer</h1>
          <div className="flex gap-2">
            <button
              onClick={onCreateFolderToggle}
              className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition"
            >
              📁 New Folder
            </button>
            <label
              className={`bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition cursor-pointer ${
                isUploading ? "opacity-60 cursor-not-allowed" : ""
              }`}
            >
              📤 {isUploading ? "Enviando..." : "Upload File(s)"}
              <input
                type="file"
                onChange={onFileSelect}
                disabled={isUploading}
                multiple
                className="hidden"
              />
            </label>
            <label
              className={`bg-purple-600 text-white px-4 py-2 rounded-lg hover:bg-purple-700 transition cursor-pointer ${
                isUploading ? "opacity-60 cursor-not-allowed" : ""
              }`}
            >
              📂 {isUploading ? "Enviando..." : "Upload Folder"}
              <input
                type="file"
                onChange={onFolderSelect}
                disabled={isUploading}
                className="hidden"
                {...({ webkitdirectory: "", directory: "" } as any)}
              />
            </label>
          </div>
        </div>
      </div>
    </div>
  )
}
