interface UploadProgressProps {
  readonly progress: number | null
}

export function UploadProgress({ progress }: Readonly<UploadProgressProps>) {
  if (progress === null) return null

  return (
    <div className="mb-4">
      <div className="flex justify-between text-sm mb-2">
        <span className="text-gray-600">Uploading file...</span>
        <span className="text-gray-600 font-semibold">{progress}%</span>
      </div>
      <progress 
        className="progress progress-primary w-full" 
        value={progress} 
        max="100"
      />
    </div>
  )
}
