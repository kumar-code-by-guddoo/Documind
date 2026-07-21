import type { Message, Citation } from '../../types'
import CopyButton from './CopyButton'

interface MessageBubbleProps {
  message: Message
  onCitationClick?: (citation: Citation) => void
}

function parseCitationRefs(
  content: string,
): Array<{ type: 'text' | 'ref'; value: string; index?: number }> {
  const parts: Array<{ type: 'text' | 'ref'; value: string; index?: number }> =
    []
  const regex = /\[(\d+)\]/g
  let last = 0
  let match: RegExpExecArray | null

  while ((match = regex.exec(content)) !== null) {
    if (match.index > last) {
      parts.push({ type: 'text', value: content.slice(last, match.index) })
    }
    parts.push({
      type: 'ref',
      value: match[0],
      index: parseInt(match[1], 10),
    })
    last = match.index + match[0].length
  }

  if (last < content.length) {
    parts.push({ type: 'text', value: content.slice(last) })
  }

  return parts
}

export default function MessageBubble({
  message,
  onCitationClick,
}: MessageBubbleProps) {
  const isUser = message.role === 'user'
  const isStreaming = message.streaming === true
  const parts = isUser ? null : parseCitationRefs(message.content)

  return (
    <div className={`flex ${isUser ? 'justify-end' : 'justify-start'} mb-4`}>
      {!isUser && (
        <div className="mr-2 mt-1 h-8 w-8 rounded-full bg-gradient-to-br from-primary-500 to-primary-700 flex items-center justify-center shrink-0">
          <span className="text-xs font-bold text-white">AI</span>
        </div>
      )}

      <div
        className={`max-w-[75%] ${isUser ? 'items-end' : 'items-start'} flex flex-col`}
      >
        <div
          className={`relative group rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
            isUser
              ? 'bg-primary-600 text-white rounded-tr-sm'
              : 'bg-gray-100 text-gray-800 rounded-tl-sm'
          }`}
        >
          {!isUser && <CopyButton text={message.content} />}
          {isUser ? (
            <p className="whitespace-pre-wrap">{message.content}</p>
          ) : (
            <p className="whitespace-pre-wrap">
              {parts?.map((part, i) => {
                if (part.type === 'text') return <span key={i}>{part.value}</span>
                const citation = message.citations[part.index! - 1]
                return (
                  <button
                    key={i}
                    onClick={() => citation && onCitationClick?.(citation)}
                    className="inline-flex items-center justify-center h-4 w-4 rounded bg-primary-200 text-primary-800 text-[10px] font-bold mx-0.5 hover:bg-primary-300 transition-colors cursor-pointer"
                    title={
                      citation?.pageNumber != null
                        ? `Page ${citation.pageNumber}`
                        : undefined
                    }
                  >
                    {part.index}
                  </button>
                )
              })}
              {isStreaming && (
                <span className="inline-block w-0.5 h-4 bg-gray-600 ml-0.5 animate-blink align-middle" />
              )}
            </p>
          )}
        </div>

        {message.citations.length > 0 && !isStreaming && (
          <div className="mt-1.5 flex flex-wrap gap-1">
            {message.citations.map((citation, i) => (
              <button
                key={citation.chunkId ?? `citation-${i}`}
                onClick={() => onCitationClick?.(citation)}
                className="inline-flex items-center gap-1 rounded-full border border-gray-200 bg-white px-2 py-0.5 text-xs text-gray-600 hover:border-primary-400 hover:text-primary-600 transition-colors shadow-sm"
              >
                <span className="h-3.5 w-3.5 rounded-full bg-primary-100 text-primary-700 text-[9px] font-bold flex items-center justify-center">
                  {i + 1}
                </span>
                {citation.documentName && (
                  <span className="truncate max-w-[120px]">
                    {citation.documentName}
                  </span>
                )}
                {citation.pageNumber != null && (
                  <span className="text-gray-400">p.{citation.pageNumber}</span>
                )}
              </button>
            ))}
          </div>
        )}
      </div>

      {isUser && (
        <div className="ml-2 mt-1 h-8 w-8 rounded-full bg-gray-300 flex items-center justify-center shrink-0">
          <span className="text-xs font-bold text-gray-600">You</span>
        </div>
      )}
    </div>
  )
}
