
import { useEffect } from "react"

interface MessageAlertProps {
    type: "error" | "success"
    message: string | null
    onClose: () => void
    autoDismissMs?: number // Auto-dismiss after this many milliseconds (only for success)
}

export function MessageAlert({ type, message, onClose, autoDismissMs = 3000 }: MessageAlertProps) {
    useEffect(() => {
        // Only auto-dismiss success messages
        if (message && type === "success" && autoDismissMs > 0) {
            const timer = setTimeout(onClose, autoDismissMs)
            return () => clearTimeout(timer)
        }
    }, [message, type, onClose, autoDismissMs])

    if (!message) return null

    const isError = type === "error"
    const bgColor = isError ? "bg-red-50" : "bg-green-50"
    const borderColor = isError ? "border-red-200" : "border-green-200"
    const textColor = isError ? "text-red-700" : "text-green-700"

    return (
        <div className={`mb-4 p-4 ${bgColor} border ${borderColor} rounded-lg ${textColor}`}>
            <div className="flex justify-between items-start">
                <pre className="text-sm whitespace-pre-wrap font-mono break-all flex-1">
                    {message}
                </pre>
                <button
                    onClick={onClose}
                    className="ml-4 text-xl leading-none flex-shrink-0"
                >
                    ✕
                </button>
            </div>
        </div>
    )
}
