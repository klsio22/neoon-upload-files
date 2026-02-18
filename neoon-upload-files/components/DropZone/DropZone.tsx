"use client"

import { useRef, useState, DragEvent } from "react"
import type { DropZoneProps } from "./types"
import { processDataTransferItems, processFileList } from "./fileSystemUtils"

export function DropZone({ isUploading, onUpload }: Readonly<DropZoneProps>) {
    const [isDragging, setIsDragging] = useState(false)
    const fileInputRef = useRef<HTMLInputElement>(null)
    const folderInputRef = useRef<HTMLInputElement | null>(null)

    // webkitdirectory is not in React's InputHTMLAttributes, so we set it via ref callback
    const setFolderInputRef = (el: HTMLInputElement | null) => {
        folderInputRef.current = el
        if (el) el.setAttribute('webkitdirectory', '')
    }

    const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
        e.preventDefault()
        e.stopPropagation()
        setIsDragging(true)
    }

    const handleDragLeave = (e: DragEvent<HTMLDivElement>) => {
        e.preventDefault()
        e.stopPropagation()
        setIsDragging(false)
    }

    const handleDrop = async (e: DragEvent<HTMLDivElement>) => {
        e.preventDefault()
        e.stopPropagation()
        setIsDragging(false)

        if (isUploading || !e.dataTransfer.items.length) return

        const result = await processDataTransferItems(e.dataTransfer.items)
        if (result.files.length > 0) onUpload(result)
    }

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (!e.target.files || e.target.files.length === 0) return
        onUpload(processFileList(e.target.files))
        e.target.value = ""
    }

    // Use darker background and keep it dark on hover for better contrast
    let stateClass = "border-base-300 bg-gray-800 text-white hover:border-primary hover:bg-gray-700 cursor-pointer"
    if (isUploading) {
        stateClass = "border-base-300 bg-gray-800 text-white opacity-60 cursor-not-allowed"
    } else if (isDragging) {
        stateClass = "border-primary bg-primary/20 scale-[1.02] text-white"
    }

    const dropZoneClass = [
        "relative rounded-2xl border-2 border-dashed transition-all duration-200 p-12",
        "flex flex-col items-center justify-center gap-4 text-center",
        stateClass,
    ].join(" ")
    // derive icon symbol without nested ternary
    let iconSymbol = "☁️"
    if (isUploading) {
        iconSymbol = "⏳"
    } else if (isDragging) {
        iconSymbol = "📂"
    }

    // derive content block without nested ternary
    let contentBlock: React.ReactNode
    if (isUploading) {
        contentBlock = (
            <div className="flex flex-col items-center gap-2">
                <p className="text-lg font-semibold">Uploading...</p>
                <span className="loading loading-dots loading-md text-primary" />
            </div>
        )
    } else if (isDragging) {
        contentBlock = <p className="text-lg font-bold text-primary">Drop here to upload!</p>
    } else {
        contentBlock = (
            <>
                <div>
                    <p className="text-lg font-semibold">Drag &amp; drop files or folders here</p>
                    <p className="text-sm text-base-content/60 mt-1">
                        Supports multiple files and nested folders simultaneously
                    </p>
                </div>

                <div className="divider text-center text-xs text-base-content/40 w-48 mx-auto">or</div>

                <div className="dropdown dropdown-top">
                    <button tabIndex={0} type="button" className="btn btn-primary btn-sm gap-2">
                        📂 Select Files or Folder
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3" viewBox="0 0 20 20" fill="currentColor">
                            <path fillRule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clipRule="evenodd" />
                        </svg>
                    </button>
                    <ul tabIndex={0} className="dropdown-content menu bg-base-100 rounded-box z-10 w-52 p-2 shadow mb-1">
                        <li>
                            <button type="button" onClick={() => fileInputRef.current?.click()}>
                                📄 Files (multiple)
                            </button>
                        </li>
                        <li>
                            <button type="button" onClick={() => folderInputRef.current?.click()}>
                                📁 Folder (with subfolders)
                            </button>
                        </li>
                    </ul>
                </div>
            </>
        )
    }

    return (
        <div onDragOver={handleDragOver} onDragLeave={handleDragLeave} onDrop={handleDrop} className={dropZoneClass}>
            {/* Hidden inputs */}
            <input ref={fileInputRef} type="file" multiple className="hidden" onChange={handleInputChange} disabled={isUploading} />
            <input
                ref={setFolderInputRef}
                type="file"
                multiple
                className="hidden"
                onChange={handleInputChange}
                disabled={isUploading}
            />

            {/* Icon */}
            <div className={`text-6xl transition-transform duration-200 ${isDragging ? "scale-125" : ""}`}>
                {iconSymbol}
            </div>

            {/* Content */}
            {contentBlock}
        </div>
    )
}
