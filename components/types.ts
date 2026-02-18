export interface FileItem {
  name: string
  path: string
  type: "file" | "folder"
  size?: number
  modified?: Date
}

export const FILE_ICONS: Record<string, string> = {
  // Images
  jpg: "JPG",
  jpeg: "JPG",
  png: "PNG",
  gif: "GIF",
  webp: "WEBP",
  svg: "SVG",
  // Documents
  pdf: "PDF",
  doc: "DOC",
  docx: "DOCX",
  txt: "TXT",
  md: "MD",
  // Code
  lua: "LUA",
  js: "JS",
  ts: "TS",
  json: "JSON",
  sql: "SQL",
  xml: "XML",
  // Archives
  zip: "ZIP",
  rar: "RAR",
  tar: "TAR",
  gz: "GZ",
  // Media
  mp4: "MP4",
  mp3: "MP3",
  wav: "WAV",
}

export function getFileIcon(name: string): string {
  const ext = name.split(".").pop()?.toLowerCase() ?? ""
  return FILE_ICONS[ext] ?? "FILE"
}

export function formatFileSize(bytes?: number): string {
  if (!bytes) return "-"
  if (bytes < 1024) return bytes + " B"
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB"
  return (bytes / (1024 * 1024)).toFixed(1) + " MB"
}
