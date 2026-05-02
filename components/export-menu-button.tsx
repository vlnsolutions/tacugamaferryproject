'use client'

import { Download, FileSpreadsheet } from 'lucide-react'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import {
  exportRowsToExcel,
  exportRowsToPdf,
  exportRowsToCsv,
  type ExportColumn,
  type ExportRow,
} from '@/lib/export-utils'
import { cn } from '@/lib/utils'

type ExportMenuButtonProps = {
  fileName: string
  title: string
  columns: ExportColumn[]
  rows: ExportRow[]
  buttonLabel?: string // Kept for interface compatibility, though not used in the new UI
  className?: string
}

export function ExportMenuButton({
  fileName,
  title,
  columns,
  rows,
  className,
}: ExportMenuButtonProps) {
  const handleExcelExport = () => {
    exportRowsToExcel({ columns, rows, fileName, title })
    toast.success('Excel export downloaded.')
  }

  const handlePdfExport = () => {
    exportRowsToPdf({ columns, rows, fileName, title })
    toast.success('Generating PDF report...')
  }

  const handleCsvExport = () => {
    exportRowsToCsv({ columns, rows, fileName })
    toast.success('CSV export downloaded.')
  }

  return (
    <div className={cn("flex items-center gap-2", className)}>
      <Button
        type="button"
        onClick={handlePdfExport}
        className="h-9 px-3.5 sm:px-4 bg-[#e11d48] hover:bg-[#be123c] text-white shadow-sm font-semibold rounded-[10px]"
      >
        <Download className="mr-2 h-4 w-4" />
        Export PDF
      </Button>
      
      <Button
        type="button"
        onClick={handleExcelExport}
        className="h-9 px-3.5 sm:px-4 bg-[#d97706] hover:bg-[#b45309] text-white shadow-sm font-semibold rounded-[10px]"
      >
        <FileSpreadsheet className="mr-2 h-4 w-4" />
        Export Excel
      </Button>
      
      <Button
        type="button"
        onClick={handleCsvExport}
        className="h-9 px-3.5 sm:px-4 bg-[#16a34a] hover:bg-[#15803d] text-white shadow-sm font-semibold rounded-[10px]"
      >
        <Download className="mr-2 h-4 w-4" />
        Export CSV
      </Button>
    </div>
  )
}
