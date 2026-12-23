"use client"

type BookingDialogProps = {
  code: unknown | null
  onClose: () => void
  onChanged: () => void
}

export function BookingDialog({
  code,
  onClose,
}: BookingDialogProps) {
  if (!code) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="rounded-xl bg-white p-6 shadow-xl">
        <h2 className="text-xl font-bold">
          Booking Details
        </h2>

        <p className="my-4">
          Booking information
        </p>

        <button
          onClick={onClose}
          className="rounded-lg bg-black px-4 py-2 text-white"
        >
          Close
        </button>
      </div>
    </div>
  )
}
