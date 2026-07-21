import { useCallback } from 'react'
import { useDropzone } from 'react-dropzone'
import { UploadCloud, X, CheckCircle2, AlertCircle, FileText } from 'lucide-react'
import { useUpload } from '../../hooks/useUpload'
import { toast } from '../../hooks/useToast'
import type { UploadProgress } from '../../types'
import type { FileRejection } from 'react-dropzone'

const ACCEPTED_TYPES = {
  'application/pdf': ['.pdf'],
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'],
  'text/plain': ['.txt'],
  'text/markdown': ['.md'],
  'image/png': ['.png'],
  'image/jpeg': ['.jpg', '.jpeg'],
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx'],
}

function ProgressItem({ upload }: { upload: UploadProgress }) {
  const icon = {
    pending: <FileText className="h-4 w-4 text-gray-400" />,
    uploading: <FileText className="h-4 w-4 text-primary-500" />,
    done: <CheckCircle2 className="h-4 w-4 text-green-500" />,
    error: <AlertCircle className="h-4 w-4 text-red-500" />,
  }[upload.status]

  return (
    <div className="flex items-center gap-3 py-2">
      {icon}
      <div className="flex-1 min-w-0">
        <p className="text-sm text-gray-700 truncate">{upload.file.name}</p>
        {upload.status === 'uploading' && (
          <div className="mt-1 h-1.5 w-full rounded-full bg-gray-200 overflow-hidden">
            <div
              className="h-full bg-primary-500 rounded-full transition-all duration-200"
              style={{ width: `${upload.progress}%` }}
            />
          </div>
        )}
        {upload.status === 'error' && (
          <p className="text-xs text-red-500 mt-0.5">{upload.error}</p>
        )}
      </div>
      {upload.status === 'done' && (
        <span className="text-xs text-green-600 font-medium">Done</span>
      )}
      {upload.status === 'uploading' && (
        <span className="text-xs text-gray-500">{upload.progress}%</span>
      )}
    </div>
  )
}

export default function DocumentUpload() {
  const { uploads, uploadFiles, clearCompleted } = useUpload()

  const onDrop = useCallback(
    (acceptedFiles: File[]) => {
      if (acceptedFiles.length > 0) {
        void uploadFiles(acceptedFiles)
      }
    },
    [uploadFiles],
  )

  const onDropRejected = useCallback((rejectedFiles: FileRejection[]) => {
    rejectedFiles.forEach(({ file }) => {
      toast({
        title: 'File not supported',
        description: `${file.name} — only PDF, DOCX, images, and spreadsheets are accepted`,
        variant: 'error',
      })
    })
  }, [])

  const { getRootProps, getInputProps, isDragActive, isDragReject } = useDropzone({
    onDrop,
    onDropRejected,
    accept: ACCEPTED_TYPES,
    multiple: true,
    maxSize: 50 * 1024 * 1024, // 50 MB
  })

  const activeUploads = uploads.filter(
    (u) => u.status === 'uploading' || u.status === 'pending',
  )
  const finishedUploads = uploads.filter(
    (u) => u.status === 'done' || u.status === 'error',
  )

  return (
    <div className="space-y-3">
      <div
        {...getRootProps()}
        className={`cursor-pointer rounded-xl border-2 border-dashed p-8 text-center transition-all ${
          isDragActive && !isDragReject
            ? 'border-primary-500 bg-primary-50'
            : isDragReject
            ? 'border-red-400 bg-red-50'
            : 'border-gray-300 bg-gray-50 hover:border-primary-400 hover:bg-primary-50/50'
        }`}
      >
        <input {...getInputProps()} />
        <UploadCloud
          className={`mx-auto mb-3 h-10 w-10 ${
            isDragActive ? 'text-primary-500' : 'text-gray-400'
          }`}
        />
        {isDragReject ? (
          <p className="text-sm font-medium text-red-600">
            File type not supported
          </p>
        ) : isDragActive ? (
          <p className="text-sm font-medium text-primary-600">
            Drop files to upload
          </p>
        ) : (
          <>
            <p className="text-sm font-medium text-gray-700">
              Drag & drop files here, or{' '}
              <span className="text-primary-600 hover:underline">browse</span>
            </p>
            <p className="mt-1 text-xs text-gray-500">
              PDF, DOCX, TXT, MD, PNG, JPG, XLSX — up to 50 MB each
            </p>
          </>
        )}
      </div>

      {uploads.length > 0 && (
        <div className="rounded-lg border border-gray-200 bg-white p-3 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
              Uploads
            </p>
            {finishedUploads.length > 0 && activeUploads.length === 0 && (
              <button
                onClick={clearCompleted}
                className="flex items-center gap-1 text-xs text-gray-400 hover:text-gray-600 transition-colors"
              >
                <X className="h-3 w-3" />
                Clear
              </button>
            )}
          </div>
          <div className="divide-y divide-gray-100">
            {uploads.map((upload, i) => (
              <ProgressItem key={`${upload.file.name}-${i}`} upload={upload} />
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
