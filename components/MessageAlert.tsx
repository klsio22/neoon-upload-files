"use client"

import { useEffect } from "react"

interface MessageAlertProps {
  type: "error" | "success"
  message: string | null
  onClose: () => void
  autoDismissMs?: number
}

export function MessageAlert({
  type,
  message,
  onClose,
  autoDismissMs = 3000,
}: Readonly<MessageAlertProps>) {
  useEffect(() => {
    if (message && type === "success" && autoDismissMs > 0) {
      const timer = setTimeout(onClose, autoDismissMs)
      return () => clearTimeout(timer)
    }
  }, [message, type, onClose, autoDismissMs])

  if (!message) return null

  const isError = type === "error"
  const alertClass = isError ? "alert-error" : "alert-success"
  const icon = isError ? (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      className="h-6 w-6 shrink-0 stroke-current"
      fill="none"
      viewBox="0 0 24 24"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="2"
        d="M10 14l1.26-2.75.75-1.48.75 1.48L14 14m-4 0h4m7-4a9 9 0 11-18 0 9 9 0 0118 0z"
      />
    </svg>
  ) : (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      className="h-6 w-6 shrink-0 stroke-current"
      fill="none"
      viewBox="0 0 24 24"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="2"
        d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
      />
    </svg>
  )

  return (
    <div className="fixed left-0 right-0 bottom-4 flex justify-center z-50 pointer-events-none">
      <div className="toast">
        <div role="alert" className={`alert ${alertClass} mb-0 pointer-events-auto`}>
          {icon}
          <div className="flex-1">
            <pre className="text-sm whitespace-pre-wrap font-mono break-all">
              {message}
            </pre>
          </div>
          <button onClick={onClose} className="btn btn-sm btn-ghost">
            ✕
          </button>
        </div>
      </div>
    </div>
  )
}
