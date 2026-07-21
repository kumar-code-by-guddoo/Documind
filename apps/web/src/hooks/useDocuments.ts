import { useEffect } from 'react'
import { useQuery } from '@tanstack/react-query'
import { getDocuments } from '../api/documents'
import { useDocumentStore } from '../stores/documentStore'
import type { Document } from '../types'

function hasProcessing(docs: Document[] | undefined): boolean {
  if (!docs) return false
  return docs.some((d) => d.status === 'processing' || d.status === 'uploading')
}

export function useDocuments() {
  const setDocuments = useDocumentStore((s) => s.setDocuments)

  const query = useQuery({
    queryKey: ['documents'],
    queryFn: getDocuments,
    refetchInterval: (query) => {
      return hasProcessing(query.state.data) ? 3000 : false
    },
  })

  useEffect(() => {
    if (query.data) {
      setDocuments(query.data)
    }
  }, [query.data, setDocuments])

  return query
}
