"use client"

import { ProtectedRoute } from "@/components/ProtectedRoute"
import { FileManager } from "@/components/FileManager"

export default function Home() {
  return (
    <ProtectedRoute>
      <FileManager />
    </ProtectedRoute>
  )
}
