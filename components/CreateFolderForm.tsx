import React, { ChangeEvent } from "react"

interface CreateFolderFormProps {
  isOpen: boolean
  folderName: string
  onFolderNameChange: (name: string) => void
  onCreateClick: () => void
  onCancelClick: () => void
}

export function CreateFolderForm({
  isOpen,
  folderName,
  onFolderNameChange,
  onCreateClick,
  onCancelClick,
}: Readonly<CreateFolderFormProps>) {
  if (!isOpen) return null

  return (
    <div className="mb-4 p-4 bg-gray-50 border border-gray-200 rounded-lg text-zinc-800">
      <div className="flex gap-2">
        <input
          type="text"
          value={folderName}
          onChange={(e: ChangeEvent<HTMLInputElement>) => onFolderNameChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") onCreateClick()
          }}
          placeholder="Folder name..."
          className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-600"
          autoFocus
        />
        <button
          onClick={onCreateClick}
          className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition"
        >
          Create
        </button>
        <button
          onClick={onCancelClick}
          className="bg-gray-400 text-white px-4 py-2 rounded-lg hover:bg-gray-500 transition"
        >
          Cancel
        </button>
      </div>
    </div>
  )
}
