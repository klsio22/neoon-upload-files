"use client"

import React, { useState, ChangeEvent, FormEvent } from "react"
import axios, { AxiosError } from "axios"

interface UploadResponse {
  success: boolean
  fileName?: string
  originalName?: string
  awsConfigured?: boolean
  error?: string
  details?: string
}

interface UploadError {
  error?: string
  details?: string
}

export default function Upload() {
  const [file, setFile] = useState<File | null>(null)
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [uploadedFiles, setUploadedFiles] = useState<UploadResponse[]>([])

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const selectedFile = event.target.files?.[0]
    if (selectedFile) {
      setFile(selectedFile)
      setError(null)
      setMessage(null)
    }
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    if (!file) {
      setError("Please select a file to upload")
      return
    }

    try {
      setLoading(true)
      setError(null)
      setMessage(null)

      const formData = new FormData()
      formData.append("file", file)

      const response = await axios.post<UploadResponse>("/api/upload", formData, {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      })

      if (response.data.success) {
        setMessage(
          `✅ File uploaded successfully: ${response.data.originalName}`
        )
        setUploadedFiles((prev) => [response.data, ...prev])
        setFile(null)

        // Reset file input
        const fileInput = document.querySelector(
          'input[type="file"]'
        ) as HTMLInputElement
        if (fileInput) {
          fileInput.value = ""
        }
      }
    } catch (err) {
      const axiosError = err as AxiosError<UploadError>
      const errorMessage =
        axiosError.response?.data?.details ||
        axiosError.response?.data?.error ||
        "Failed to upload file"
      setError(errorMessage)
      console.error("Upload error:", err)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md mx-auto bg-white rounded-lg shadow-md p-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Upload Files</h1>
        <p className="text-gray-600 text-sm mb-6">
          Upload your files to S3 storage
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center hover:border-indigo-400 transition">
            <input
              type="file"
              onChange={handleFileChange}
              accept="image/*"
              className="hidden"
              id="file-input"
              disabled={loading}
            />
            <label
              htmlFor="file-input"
              className="cursor-pointer block"
            >
              <div className="text-gray-600">
                {file ? (
                  <div>
                    <p className="font-semibold text-indigo-600">{file.name}</p>
                    <p className="text-sm text-gray-500">
                      {(file.size / 1024 / 1024).toFixed(2)} MB
                    </p>
                  </div>
                ) : (
                  <div>
                    <p className="text-gray-700 font-medium">
                      Click to select a file
                    </p>
                    <p className="text-sm text-gray-500 mt-1">
                      or drag and drop
                    </p>
                  </div>
                )}
              </div>
            </label>
          </div>

          {error && (
            <div className="bg-red-50 border border-red-200 rounded-md p-3">
              <p className="text-red-800 text-sm font-medium">Error</p>
              <p className="text-red-700 text-sm">{error}</p>
            </div>
          )}

          {message && (
            <div className="bg-green-50 border border-green-200 rounded-md p-3">
              <p className="text-green-800 text-sm">{message}</p>
            </div>
          )}

          <button
            type="submit"
            disabled={loading || !file}
            className="w-full bg-indigo-600 text-white font-bold py-2 px-4 rounded-md hover:bg-indigo-700 transition disabled:bg-gray-400 disabled:cursor-not-allowed"
          >
            {loading ? "Uploading..." : "Upload File"}
          </button>
        </form>

        {uploadedFiles.length > 0 && (
          <div className="mt-8 pt-8 border-t">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">
              Recently Uploaded
            </h2>
            <ul className="space-y-2">
              {uploadedFiles.slice(0, 5).map((item, index) => (
                <li
                  key={index}
                  className="bg-gray-50 rounded p-3 text-sm break-all"
                >
                  <p className="font-medium text-gray-800">
                    {item.originalName}
                  </p>
                  <p className="text-gray-600 text-xs mt-1">
                    ID: {item.fileName}
                  </p>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  )
}
