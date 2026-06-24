import { isTauri } from '@tauri-apps/api/core'
import { open, save } from '@tauri-apps/plugin-dialog'
import { readTextFile, writeFile } from '@tauri-apps/plugin-fs'

const FILTER_LABELS: Record<string, string> = {
  docx: 'Word document',
  pdf: 'PDF document',
  txt: 'Plain text',
  html: 'HTML page',
  json: 'CV Manager project',
}

export interface PickTextFileOptions {
  accept: string
  extension: string
  label: string
}

export interface PickedTextFile {
  content: string
  fileName: string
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

export async function pickTextFile(options: PickTextFileOptions): Promise<PickedTextFile | null> {
  if (isTauri()) {
    const path = await open({
      multiple: false,
      filters: [{ name: options.label, extensions: [options.extension] }],
    })

    if (!path || typeof path !== 'string') {
      return null
    }

    const content = await readTextFile(path)
    const fileName = path.split(/[/\\]/).pop() ?? `import.${options.extension}`
    return { content, fileName }
  }

  return pickTextFileInBrowser(options.accept)
}

function pickTextFileInBrowser(accept: string): Promise<PickedTextFile | null> {
  return new Promise((resolve) => {
    const input = document.createElement('input')
    input.type = 'file'
    input.accept = accept
    input.style.display = 'none'

    const cleanup = () => {
      input.remove()
    }

    input.addEventListener('change', async () => {
      const file = input.files?.[0]
      cleanup()

      if (!file) {
        resolve(null)
        return
      }

      try {
        resolve({
          content: await file.text(),
          fileName: file.name,
        })
      } catch {
        resolve(null)
      }
    })

    document.body.appendChild(input)
    input.click()
  })
}

export function runningInTauri(): boolean {
  return isTauri()
}
