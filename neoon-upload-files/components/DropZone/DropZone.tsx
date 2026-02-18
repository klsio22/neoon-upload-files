"use client"

import { useRef, useState, DragEvent } from "react"
import type { DropZoneProps } from "./types"
import { processDataTransferItems, processFileList } from "./fileSystemUtils"

export function DropZone({ isUploading, onUpload }: Readonly<DropZoneProps>) {
    const [isDragging, setIsDragging] = useState(false)
    const fileInputRef = useRef<HTMLInputElement>(null)
    const folderInputRef = useRef<HTMLInputElement>(null)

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

    let stateClass = "border-base-300 bg-base-200 hover:border-primary hover:bg-primary/5 cursor-pointer"
    if (isUploading) {
        stateClass = "border-base-300 bg-base-200 opacity-60 cursor-not-allowed"
    } else if (isDragging) {
        stateClass = "border-primary bg-primary/10 scale-[1.02]"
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

                <div className="divider text-center text-xs text-base-content/40 w-48">or</div>

                <div className="flex gap-3 flex-wrap justify-center">
                    <button type="button" className="btn btn-primary btn-sm gap-2" onClick={() => fileInputRef.current?.click()}>
                        📄 Select Files
                    </button>
                    <button type="button" className="btn btn-secondary btn-sm gap-2" onClick={() => folderInputRef.current?.click()}>
                        📁 Select Folder
                    </button>
                </div>
            </>
        )
    }

    return (
        <div onDragOver={handleDragOver} onDragLeave={handleDragLeave} onDrop={handleDrop} className={dropZoneClass}>
            {/* Hidden inputs */}
            <input ref={fileInputRef} type="file" multiple className="hidden" onChange={handleInputChange} disabled={isUploading} />
            <input
                ref={folderInputRef}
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
