import { useEffect, type ReactElement } from 'react'
import * as RadixToast from '@radix-ui/react-toast'
import { CheckCircle2, XCircle, Info, X } from 'lucide-react'
import { registerToastHandler, useToastState } from '../../hooks/useToast'
import type { ToastVariant } from '../../hooks/useToast'

const variantStyles: Record<ToastVariant, { container: string; icon: ReactElement }> = {
  success: {
    container: 'border-green-200 bg-white',
    icon: <CheckCircle2 className="h-5 w-5 text-green-500 shrink-0 mt-0.5" />,
  },
  error: {
    container: 'border-red-200 bg-white',
    icon: <XCircle className="h-5 w-5 text-red-500 shrink-0 mt-0.5" />,
  },
  info: {
    container: 'border-blue-200 bg-white',
    icon: <Info className="h-5 w-5 text-blue-500 shrink-0 mt-0.5" />,
  },
}

export default function Toaster() {
  const { toasts, addToast, removeToast } = useToastState()

  useEffect(() => {
    registerToastHandler(addToast)
  }, [addToast])

  return (
    <RadixToast.Provider swipeDirection="right" duration={4000}>
      {toasts.map((t) => {
        const { container, icon } = variantStyles[t.variant]
        return (
          <RadixToast.Root
            key={t.id}
            className={`pointer-events-auto flex items-start gap-3 rounded-xl border p-4 shadow-lg transition-all data-[state=open]:animate-in data-[state=closed]:animate-out data-[swipe=end]:animate-out data-[state=closed]:fade-out-80 data-[state=open]:slide-in-from-bottom-2 data-[state=closed]:slide-out-to-right-full ${container}`}
            onOpenChange={(open) => {
              if (!open) removeToast(t.id)
            }}
          >
            {icon}
            <div className="flex-1 min-w-0">
              <RadixToast.Title className="text-sm font-semibold text-gray-900">
                {t.title}
              </RadixToast.Title>
              {t.description && (
                <RadixToast.Description className="mt-0.5 text-sm text-gray-500 line-clamp-2">
                  {t.description}
                </RadixToast.Description>
              )}
            </div>
            <RadixToast.Close className="rounded-md p-1 text-gray-400 hover:text-gray-600 transition-colors shrink-0">
              <X className="h-4 w-4" />
            </RadixToast.Close>
          </RadixToast.Root>
        )
      })}

      <RadixToast.Viewport className="fixed bottom-0 right-0 z-50 flex max-h-screen w-full max-w-sm flex-col-reverse gap-2 p-6 sm:flex-col" />
    </RadixToast.Provider>
  )
}
