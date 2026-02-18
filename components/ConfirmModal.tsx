"use client"

import { useRef, useEffect } from "react"

interface ConfirmModalProps {
  readonly isOpen: boolean
  readonly title: string
  readonly message: string
  readonly onConfirm: () => void
  readonly onCancel: () => void
  readonly confirmText?: string
  readonly cancelText?: string
  readonly isDangerous?: boolean
}

export function ConfirmModal({
  isOpen,
  title,
  message,
  onConfirm,
  onCancel,
  confirmText = "Confirm",
  cancelText = "Cancel",
  isDangerous = false,
}: Readonly<ConfirmModalProps>) {
  const modalRef = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    if (isOpen && modalRef.current) {
      modalRef.current.showModal()
    } else if (!isOpen && modalRef.current?.open) {
      modalRef.current.close()
    }
  }, [isOpen])

  const handleConfirm = () => {
    onConfirm()
    modalRef.current?.close()
  }

  const handleCancel = () => {
    onCancel()
    modalRef.current?.close()
  }

  const confirmButtonClass = isDangerous
    ? "btn btn-error"
    : "btn btn-primary"

  return (
    <dialog
      id="confirm_modal"
      className="modal"
      ref={modalRef}
      onClose={handleCancel}
    >
      <div className="modal-box">
        <h3 className="font-bold text-lg">{title}</h3>
        <p className="py-4">{message}</p>
        <div className="modal-action">
          <form method="dialog" className="flex gap-2">
            <button
              type="button"
              onClick={handleCancel}
              className="btn btn-ghost"
            >
              {cancelText}
            </button>
            <button
              type="button"
              onClick={handleConfirm}
              className={confirmButtonClass}
            >
              {confirmText}
            </button>
          </form>
        </div>
      </div>
      <form method="dialog" className="modal-backdrop">
        <button onClick={handleCancel}>close</button>
      </form>
    </dialog>
  )
}
