"use client";

import { LogoutButton } from "./LogoutButton";

interface HeaderProps {
  readonly onCreateFolderToggle: () => void
}

export function Header({ onCreateFolderToggle }: HeaderProps) {
  return (
    <div className="bg-base-100 border-b border-base-300 sticky top-0 z-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold">File Manager Resources</h1>
          <div className="flex items-center gap-2">
            <button
              onClick={onCreateFolderToggle}
              className="btn btn-success btn-sm gap-2"
            >
              📁 New Folder
            </button>
            <LogoutButton />
          </div>
        </div>
      </div>
    </div>
  )
}
