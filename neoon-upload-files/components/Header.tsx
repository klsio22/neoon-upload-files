import { ChangeEvent, InputHTMLAttributes } from "react"

interface HeaderProps {
  readonly onCreateFolderToggle: () => void
  readonly onFileSelect: (event: ChangeEvent<HTMLInputElement>) => void
  readonly onFolderSelect: (event: ChangeEvent<HTMLInputElement>) => void
  readonly isUploading: boolean
}

export function Header({
  onCreateFolderToggle,
  onFileSelect,
  onFolderSelect,
  isUploading,
}: HeaderProps) {
  return (
    <div className="bg-base-100 border-b border-base-300 sticky top-0 z-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
        <div className="flex items-center justify-between mb-4">
          <h1 className="text-2xl font-bold">Added files</h1>
          <div className="flex gap-2">
            <button
              onClick={onCreateFolderToggle}
              className="btn btn-success gap-2"
            >
              📁 New Folder
            </button>
            <label
              className={`btn btn-primary gap-2 ${
                isUploading ? "btn-disabled" : ""
              }`}
            >
              📤 {isUploading ? "Uploading..." : "Upload File(s)"}
              <input
                type="file"
                onChange={onFileSelect}
                disabled={isUploading}
                multiple
                className="hidden"
              />
            </label>
            <label
              className={`btn btn-secondary gap-2 ${
                isUploading ? "btn-disabled" : ""
              }`}
            >
              📂 {isUploading ? "Uploading..." : "Upload Folder"}
              <input
                type="file"
                onChange={onFolderSelect}
                disabled={isUploading}
                className="hidden"
                {...({ webkitdirectory: "", directory: "" } as InputHTMLAttributes<HTMLInputElement>)}
              />
            </label>
          </div>
        </div>
      </div>
    </div>
  )
}
