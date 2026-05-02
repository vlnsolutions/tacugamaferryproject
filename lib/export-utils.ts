import { appConfig } from "@/lib/env"

export type ExportColumn = {
  key: string
  label: string
}

export type ExportRow = Record<string, string | number | null | undefined>

function escapeHtml(value: string) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function formatCellValue(value: ExportRow[string]) {
  if (value === null || value === undefined) {
    return ''
  }

  return String(value)
}

function buildTableMarkup(columns: ExportColumn[], rows: ExportRow[]) {
  const headerMarkup = columns
    .map((column) => `<th>${escapeHtml(column.label)}</th>`)
    .join('')

  const rowMarkup = rows
    .map((row) => {
      const cells = columns
        .map((column) => `<td>${escapeHtml(formatCellValue(row[column.key]))}</td>`)
        .join('')

      return `<tr>${cells}</tr>`
    })
    .join('')

  return { headerMarkup, rowMarkup }
}

function downloadBlob(blob: Blob, fileName: string) {
  const objectUrl = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = objectUrl
  anchor.download = fileName
  anchor.click()
  URL.revokeObjectURL(objectUrl)
}

export function exportRowsToExcel({
  columns,
  rows,
  fileName,
  title,
}: {
  columns: ExportColumn[]
  rows: ExportRow[]
  fileName: string
  title: string
}) {
  const { headerMarkup, rowMarkup } = buildTableMarkup(columns, rows)

  const workbookMarkup = `
    <html>
      <head>
        <meta charset="utf-8" />
        <style>
          body { font-family: Arial, sans-serif; padding: 24px; }
          h1 { margin: 0 0 16px; font-size: 20px; }
          table { border-collapse: collapse; width: 100%; }
          th, td { border: 1px solid #d8dee9; padding: 10px 12px; font-size: 13px; text-align: left; }
          th { background: #f5f7fb; font-weight: 700; }
        </style>
      </head>
      <body>
        <h1>${escapeHtml(title)}</h1>
        <table>
          <thead>
            <tr>${headerMarkup}</tr>
          </thead>
          <tbody>${rowMarkup}</tbody>
        </table>
      </body>
    </html>
  `

  const blob = new Blob(['\ufeff', workbookMarkup], {
    type: 'application/vnd.ms-excel;charset=utf-8;',
  })

  downloadBlob(blob, `${fileName}.xls`)
}

export function exportRowsToCsv({
  columns,
  rows,
  fileName,
}: {
  columns: ExportColumn[]
  rows: ExportRow[]
  fileName: string
}) {
  const headerRow = columns.map(c => `"${c.label.replace(/"/g, '""')}"`).join(',')
  const dataRows = rows.map(r => {
    return columns.map(c => {
      const val = formatCellValue(r[c.key])
      return `"${val.replace(/"/g, '""')}"`
    }).join(',')
  })
  
  const csvContent = [headerRow, ...dataRows].join('\n')
  const blob = new Blob(['\ufeff', csvContent], { type: 'text/csv;charset=utf-8;' })
  
  downloadBlob(blob, `${fileName}.csv`)
}

export function exportRowsToPdf({
  columns,
  rows,
  fileName,
  title,
}: {
  columns: ExportColumn[]
  rows: ExportRow[]
  fileName: string
  title: string
}) {
  const { headerMarkup, rowMarkup } = buildTableMarkup(columns, rows)
  let iframe = document.getElementById('export-print-iframe') as HTMLIFrameElement
  if (!iframe) {
    iframe = document.createElement('iframe')
    iframe.id = 'export-print-iframe'
    iframe.style.position = 'fixed'
    iframe.style.right = '0'
    iframe.style.bottom = '0'
    iframe.style.width = '0'
    iframe.style.height = '0'
    iframe.style.border = 'none'
    iframe.style.visibility = 'hidden'
    document.body.appendChild(iframe)
  }

  const printDocument = iframe.contentWindow?.document
  if (!printDocument || !iframe.contentWindow) return false

  printDocument.open()
  printDocument.write(`<!DOCTYPE html><html><head><meta charset="utf-8" /><title>${escapeHtml(title)}</title><style>
    @page { size: A4 landscape; margin: 0; }
    html, body { margin: 0 !important; padding: 0 !important; width: 100%; height: 100%; background: #ffffff; -webkit-print-color-adjust: exact; print-color-adjust: exact; font-family: 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; overflow-x: hidden; }
    *, *::before, *::after { box-sizing: border-box; }
    .header-bg { margin: -20px 0 0 0 !important; padding: 60px 40px 30px 40px !important; background-color: #0f172a; border-bottom: 8px solid #2563eb; width: 100%; display: block; }
    h1 { margin: 0 0 10px 0 !important; font-size: 28px; color: #ffffff; font-weight: 600; letter-spacing: -0.01em; line-height: 1; }
    .meta { margin: 0 !important; color: #94a3b8; font-size: 11px; font-weight: 500; }
    .content { padding: 40px; }
    table { border-collapse: collapse; width: 100%; margin: 0; }
    th, td { padding: 14px 20px; font-size: 11px; text-align: left; }
    th { background-color: #2563eb; color: #ffffff; font-weight: 600; border: 1px solid #3b82f6; }
    tr:nth-child(even) { background-color: #f8fafc; }
    tr:nth-child(odd) { background-color: #ffffff; }
    td { color: #475569; border: 1px solid #f1f5f9; }
    .footer { margin-top: 40px; font-size: 10px; color: #9ca3af; text-align: center; }
  </style></head><body><div class="header-bg"><h1>${escapeHtml(title)}</h1><div class="meta">Generated on: ${new Date().toLocaleString()} | ${escapeHtml(appConfig.appName)}</div></div><div class="content"><table><thead><tr>${headerMarkup}</tr></thead><tbody>${rowMarkup}</tbody></table><div class="footer">&copy; ${new Date().getFullYear()} VLN Solutions</div></div></body></html>`)
  printDocument.close()
  setTimeout(() => { iframe.contentWindow?.focus(); iframe.contentWindow?.print(); }, 500)
  return true
}

