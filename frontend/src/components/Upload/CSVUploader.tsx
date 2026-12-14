import React, { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getBatchStatus, uploadCSV } from '@/services/api'
import { isTerminalBatchStatus, usePolling } from '@/hooks/usePolling'
import { validateFileBeforeUpload } from '@/utils/validators'
import type { BatchStatus, BatchStatusType, CSVUploaderProps } from '@/types'

interface HttpErrorLike {
  response?: {
    status?: number
    data?: {
      detail?: string | Array<{ msg?: string }>
    }
  }
}

const STATUS_LABELS: Record<BatchStatusType, string> = {
  pending: 'pendiente',
  processing: 'en progreso',
  completed: 'completado',
  error: 'error',
}

/**
 * Componente de carga de archivos CSV con drag & drop, validación cliente
 * y polling periódico del estado de procesamiento del lote.
 * Requisitos: 4.1–4.9, 13.1, 13.3
 */
export const CSVUploader: React.FC<Partial<CSVUploaderProps>> = ({
  onUploadComplete,
}) => {
  const [isDragging, setIsDragging] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [selectedFileName, setSelectedFileName] = useState<string | null>(null)
  const [activeBatchId, setActiveBatchId] = useState<string | null>(null)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [pollingError, setPollingError] = useState<string | null>(null)

  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const navigatedRef = useRef<boolean>(false)
  const navigate = useNavigate()

  const fetchBatchStatus = useCallback(async (): Promise<BatchStatus> => {
    if (!activeBatchId) {
      throw new Error('No hay un lote activo para consultar.')
    }
    return getBatchStatus(activeBatchId)
  }, [activeBatchId])

  const shouldStopPolling = useCallback((status: BatchStatus): boolean => {
    return isTerminalBatchStatus(status.status)
  }, [])

  const handlePollingError = useCallback(() => {
    setPollingError(
      'No se pudo consultar el estado del lote. Por favor, inténtalo de nuevo.'
    )
  }, [])

  const { data: batchStatus, isPolling } = usePolling<BatchStatus>(
    fetchBatchStatus,
    2000,
    shouldStopPolling,
    handlePollingError,
    Boolean(activeBatchId)
  )

  // Navega automáticamente al dashboard cuando el lote finaliza en 'completed'
  useEffect(() => {
    if (
      activeBatchId &&
      batchStatus?.status === 'completed' &&
      !navigatedRef.current
    ) {
      navigatedRef.current = true
      onUploadComplete?.(activeBatchId)
      navigate(`/dashboard?batch=${activeBatchId}`)
    }
  }, [activeBatchId, batchStatus?.status, navigate, onUploadComplete])

  const processFile = async (file: File) => {
    setErrorMessage(null)
    setPollingError(null)
    setActiveBatchId(null)
    navigatedRef.current = false

    const validation = validateFileBeforeUpload({
      name: file.name,
      size: file.size,
    })

    if (!validation.valid) {
      setSelectedFileName(null)
      setErrorMessage(validation.error ?? 'Archivo inválido')
      return
    }

    setSelectedFileName(file.name)
    setUploading(true)

    try {
      const { batch_id } = await uploadCSV(file)
      setActiveBatchId(batch_id)
    } catch (err: unknown) {
      const response = (err as HttpErrorLike)?.response
      if (response?.status === 422) {
        const detail = response.data?.detail
        if (typeof detail === 'string') {
          setErrorMessage(detail)
        } else if (Array.isArray(detail) && detail.length > 0) {
          setErrorMessage(
            detail.map((item) => item.msg ?? 'Error de validación').join('. ')
          )
        } else {
          setErrorMessage('El archivo CSV no cumple con el formato requerido.')
        }
      } else {
        setErrorMessage('No se pudo subir el archivo. Por favor, inténtalo de nuevo.')
      }
    } finally {
      setUploading(false)
    }
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      void processFile(file)
    }
    // Permite volver a seleccionar el mismo archivo si hubo un error previo
    e.target.value = ''
  }

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    e.stopPropagation()
    if (!isDragging) {
      setIsDragging(true)
    }
  }

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragging(false)
  }

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragging(false)

    const file = e.dataTransfer?.files?.[0]
    if (file) {
      void processFile(file)
    }
  }

  const isProcessingFailed = batchStatus?.status === 'error'
  const isBusy =
    uploading ||
    (Boolean(activeBatchId) &&
      isPolling &&
      batchStatus?.status !== 'completed' &&
      batchStatus?.status !== 'error')

  const currentStatusText = batchStatus
    ? STATUS_LABELS[batchStatus.status]
    : 'pendiente'

  return (
    <main
      role="main"
      aria-labelledby="upload-title"
      className="mx-auto my-12 max-w-2xl px-6"
    >
      <div className="rounded-xl border border-slate-200 bg-white p-8 shadow-sm">
        <h1
          id="upload-title"
          className="mb-2 text-2xl font-bold tracking-tight text-slate-900"
        >
          Cargar archivo CSV
        </h1>
        <p className="mb-6 text-sm text-slate-600">
          Sube un archivo en formato <code>.csv</code> (máximo 10 MB) para
          analizar el sentimiento de los comentarios de tus clientes.
        </p>

        <div
          role="region"
          aria-label="Zona para arrastrar y soltar archivo CSV"
          aria-busy={isBusy}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          className={`flex flex-col items-center justify-center rounded-xl border-2 border-dashed px-6 py-12 text-center transition-colors ${
            isDragging
              ? 'border-blue-700 bg-blue-50'
              : 'border-slate-300 bg-slate-50 hover:border-slate-400'
          }`}
        >
          <p className="mb-2 text-base font-medium text-slate-800">
            Arrastra y suelta tu archivo CSV aquí
          </p>
          <p className="mb-4 text-xs text-slate-500">
            Solo archivos .csv de hasta 10 MB
          </p>

          <input
            ref={fileInputRef}
            id="csv-file-input"
            type="file"
            accept=".csv"
            aria-label="Seleccionar archivo CSV"
            disabled={isBusy}
            onChange={handleFileChange}
            className="sr-only"
          />

          <button
            type="button"
            disabled={isBusy}
            aria-label="Elegir archivo CSV desde el equipo"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center rounded-md bg-blue-700 px-4 py-2 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-blue-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 disabled:cursor-not-allowed disabled:bg-slate-400"
          >
            Seleccionar archivo
          </button>

          {selectedFileName && !errorMessage && (
            <p className="mt-4 text-xs text-slate-600">
              Archivo seleccionado: <strong>{selectedFileName}</strong>
            </p>
          )}
        </div>

        {isBusy && (
          <div
            role="status"
            aria-live="polite"
            className="mt-6 flex items-center gap-3 rounded-lg border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-900"
          >
            <span
              aria-hidden="true"
              className="h-5 w-5 shrink-0 animate-spin rounded-full border-2 border-blue-700 border-t-transparent"
            />
            <div>
              <p className="font-medium">
                {uploading
                  ? 'Subiendo archivo...'
                  : `Procesamiento ${currentStatusText}...`}
              </p>
              {batchStatus && batchStatus.total_rows > 0 && (
                <p className="text-xs text-blue-800">
                  Filas procesadas: {batchStatus.processed_rows} de{' '}
                  {batchStatus.total_rows}
                </p>
              )}
            </div>
          </div>
        )}

        {errorMessage && (
          <div
            role="alert"
            className="mt-6 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-800"
          >
            {errorMessage}
          </div>
        )}

        {isProcessingFailed && (
          <div
            role="alert"
            className="mt-6 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-800"
          >
            El procesamiento del lote ha fallado. Por favor, verifica el archivo
            e inténtalo de nuevo.
          </div>
        )}

        {pollingError && (
          <div
            role="alert"
            className="mt-6 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-800"
          >
            {pollingError}
          </div>
        )}
      </div>
    </main>
  )
}

export default CSVUploader
