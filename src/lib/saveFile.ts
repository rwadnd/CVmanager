import { isTauri } from '@tauri-apps/api/core'
import { save } from '@tauri-apps/plugin-dialog'
import { writeFile } from '@tauri-apps/plugin-fs'

const FILTER_LABELS: Record<string, string> = {
  docx: 'Word document',
  pdf: 'PDF document',
  txt: 'Plain text',
  html: 'HTML page',
}

function extensionFromFileName(fileName: string): string {
  const dot = fileName.lastIndexOf('.')
  return dot >= 0 ? fileName.slice(dot + 1).toLowerCase() : ''
}

export async function saveBlob(blob: Blob, fileName: string): Promise<boolean> {
  if (isTauri()) {
    const extension = extensionFromFileName(fileName)
    const path = await save({
      defaultPath: fileName,
      filters: extension
        ? [{ name: FILTER_LABELS[extension] ?? 'File', extensions: [extension] }]
        : undefined,
    })

    if (!path) {
      return false
    }

    await writeFile(path, new Uint8Array(await blob.arrayBuffer()))
    return true
  }

  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = fileName
  anchor.click()
  URL.revokeObjectURL(url)
  return true
}

export async function saveText(content: string, fileName: string, mimeType: string): Promise<boolean> {
  return saveBlob(new Blob([content], { type: mimeType }), fileName)
}

export function runningInTauri(): boolean {
  return isTauri()
}
