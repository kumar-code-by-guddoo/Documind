import { useState, useRef, useEffect, type KeyboardEvent } from 'react'
import { Send, Square } from 'lucide-react'

const MAX_CHARS = 4000

interface MessageInputProps {
  onSend: (content: string) => void
  onStop?: () => void
  disabled?: boolean
  isStreaming?: boolean
}

export default function MessageInput({
  onSend,
  onStop,
  disabled = false,
  isStreaming = false,
}: MessageInputProps) {
  const [value, setValue] = useState('')
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto'
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 160)}px`
    }
  }, [value])

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  const handleSend = () => {
    const trimmed = value.trim()
    if (!trimmed || disabled || isStreaming) return
    onSend(trimmed)
    setValue('')
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto'
    }
  }

  const charsLeft = MAX_CHARS - value.length
  const isOverLimit = charsLeft < 0

  return (
    <div className="border-t border-gray-200 bg-white px-4 py-3">
      <div
        className={`flex items-end gap-2 rounded-xl border bg-white shadow-sm transition-colors ${
          isOverLimit
            ? 'border-red-400'
            : 'border-gray-300 focus-within:border-primary-500'
        }`}
      >
        <textarea
          ref={textareaRef}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={handleKeyDown}
          disabled={disabled}
          placeholder={
            isStreaming ? 'Waiting for response…' : 'Ask a question about your documents…'
          }
          rows={1}
          maxLength={MAX_CHARS + 100}
          className="flex-1 resize-none bg-transparent px-4 py-3 text-sm text-gray-800 placeholder-gray-400 focus:outline-none disabled:opacity-50 min-h-[46px] max-h-40"
        />
        <div className="flex items-center gap-1 pr-2 pb-2">
          {charsLeft < 500 && (
            <span
              className={`text-xs ${isOverLimit ? 'text-red-500' : 'text-gray-400'}`}
            >
              {charsLeft}
            </span>
          )}
          {isStreaming ? (
            <button
              onClick={onStop}
              className="rounded-lg bg-red-100 p-2 text-red-600 hover:bg-red-200 transition-colors"
              aria-label="Stop generation"
            >
              <Square className="h-4 w-4" />
            </button>
          ) : (
            <button
              onClick={handleSend}
              disabled={!value.trim() || disabled || isOverLimit}
              className="rounded-lg bg-primary-600 p-2 text-white hover:bg-primary-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              aria-label="Send message"
            >
              <Send className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>
      <p className="mt-1.5 text-center text-xs text-gray-400">
        Enter to send · Shift+Enter for new line
      </p>
    </div>
  )
}
