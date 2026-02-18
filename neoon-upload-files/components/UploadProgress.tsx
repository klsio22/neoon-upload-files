interface UploadProgressProps {
  readonly progress: number | null
}

export function UploadProgress({ progress }: Readonly<UploadProgressProps>) {
  if (progress === null) return null

  return (
    <div className="mb-4">
      <div className="flex justify-between text-xs text-gray-600 mb-1">
        <span>Enviando arquivo...</span>
        <span>{progress}%</span>
      </div>
      <div className="w-full bg-gray-200 rounded-full h-2">
        <div
          className="bg-blue-600 h-2 rounded-full transition-all duration-300"
          style={{ width: `${progress}%` }}
        />
      </div>
    </div>
  )
}
