export interface FileItem {
  name: string
  path: string
  type: "file" | "folder"
  size?: number
  modified?: Date
}

export const FILE_ICONS: Record<string, string> = {
  // Images
  jpg: "🖼️",
  jpeg: "🖼️",
  png: "🖼️",
  gif: "🖼️",
  webp: "🖼️",
  svg: "🖼️",
  // Documents
  pdf: "📕",
  doc: "📝",
  docx: "📝",
  txt: "📄",
  md: "📄",
  // Code
  lua: "📜",
  js: "📜",
  ts: "📜",
  json: "📋",
  sql: "🗄️",
  xml: "📋",
  // Archives
  zip: "📦",
  rar: "📦",
  tar: "📦",
  gz: "📦",
  // Media
  mp4: "🎬",
  mp3: "🎵",
  wav: "🎵",
}

export function getFileIcon(name: string): string {
  const ext = name.split(".").pop()?.toLowerCase() ?? ""
  return FILE_ICONS[ext] ?? "📄"
}

export function formatFileSize(bytes?: number): string {
  if (!bytes) return "-"
  if (bytes < 1024) return bytes + " B"
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB"
  return (bytes / (1024 * 1024)).toFixed(1) + " MB"
}
