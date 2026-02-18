import type { DropZoneResult } from "./types"

/**
 * Recursively reads all files from a FileSystemDirectoryEntry,
 * preserving the relative directory path for each file.
 */
async function readDirectoryEntry(
  entry: FileSystemDirectoryEntry,
  basePath: string,
): Promise<{ file: File; path: string }[]> {
  const results: { file: File; path: string }[] = []
  const reader = entry.createReader()

  // readEntries returns max 100 items per call — loop until empty batch
  const readBatch = (): Promise<FileSystemEntry[]> =>
    new Promise((resolve) => reader.readEntries(resolve))

  while (true) {
    const entries = await readBatch()
    if (entries.length === 0) break

    for (const subEntry of entries) {
      const subPath = basePath ? `${basePath}/${subEntry.name}` : subEntry.name

      if (subEntry.isFile) {
        const file = await new Promise<File>((resolve) =>
          (subEntry as FileSystemFileEntry).file(resolve),
        )
        results.push({ file, path: subPath })
      } else if (subEntry.isDirectory) {
        const nested = await readDirectoryEntry(subEntry as FileSystemDirectoryEntry, subPath)
        results.push(...nested)
      }
    }
  }

  return results
}

/**
 * Processes a DataTransferItemList from a drop event into a DropZoneResult.
 *
 * IMPORTANT: webkitGetAsEntry() MUST be called synchronously during the
 * drop event — the DataTransfer object becomes invalid after any `await`.
 * So we collect all entries first, then process them asynchronously.
 */
export async function processDataTransferItems(
  items: DataTransferItemList,
): Promise<DropZoneResult> {
  // Step 1: collect entries synchronously
  const entries: FileSystemEntry[] = []
  for (let i = 0; i < items.length; i++) {
    const entry = items[i].webkitGetAsEntry?.()
    if (entry) entries.push(entry)
  }

  // Step 2: process each entry asynchronously
  const allFiles: { file: File; path: string }[] = []

  for (const entry of entries) {
    if (entry.isFile) {
      const file = await new Promise<File>((resolve) =>
        (entry as FileSystemFileEntry).file(resolve),
      )
      allFiles.push({ file, path: file.name })
    } else if (entry.isDirectory) {
      const nested = await readDirectoryEntry(entry as FileSystemDirectoryEntry, entry.name)
      allFiles.push(...nested)
    }
  }

  // Step 3: map to indexed result
  const files: File[] = []
  const filePaths: Record<number, string> = {}
  allFiles.forEach(({ file, path }, idx) => {
    files.push(file)
    filePaths[idx] = path
  })

  return { files, filePaths }
}

/**
 * Converts a FileList (from <input type="file">) into a DropZoneResult,
 * using webkitRelativePath when available (for folder inputs).
 */
export function processFileList(fileList: FileList): DropZoneResult {
  const files: File[] = []
  const filePaths: Record<number, string> = {}

  Array.from(fileList).forEach((file, idx) => {
    files.push(file)
    const relativePath =
      "webkitRelativePath" in file && (file as File & { webkitRelativePath: string }).webkitRelativePath
        ? (file as File & { webkitRelativePath: string }).webkitRelativePath
        : file.name
    filePaths[idx] = relativePath
  })

  return { files, filePaths }
}
