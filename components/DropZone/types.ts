export interface DropZoneResult {
  files: File[]
  filePaths: Record<number, string>
}

export interface DropZoneProps {
  readonly isUploading: boolean
  readonly onUpload: (result: DropZoneResult) => void
}
