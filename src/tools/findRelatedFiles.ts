import { z } from 'zod'
import type { ToolFn } from '../../types'
import { existsSync } from 'fs'
import { join, dirname, basename, extname } from 'path'

export const findRelatedFilesToolDefinition = {
  name: 'find_related_files',
  parameters: z.object({
    filePath: z.string().describe('Main file path to find related files for'),
    additionalPaths: z.array(z.string()).optional().describe('Additional file paths to check'),
    extensions: z.array(z.string()).optional().default(['.ts', '.html', '.scss', '.css', '.spec.ts']).describe('File extensions to look for'),
  }),
  description: 'Find related Angular component files (TypeScript, template, styles) based on a main file path',
}

type Args = z.infer<typeof findRelatedFilesToolDefinition.parameters>

interface RelatedFile {
  path: string
  exists: boolean
  type: string
}

interface FindRelatedFilesResult {
  success: boolean
  mainFile: string
  relatedFiles: RelatedFile[]
  error?: string
}

export const findRelatedFiles: ToolFn<Args, FindRelatedFilesResult> = async ({ toolArgs }) => {
  const { filePath, additionalPaths = [], extensions = ['.ts', '.html', '.scss', '.css', '.spec.ts'] } = toolArgs
  
  try {
    const relatedFiles: RelatedFile[] = []
    const seenPaths = new Set<string>()
    
    // Add main file
    if (existsSync(filePath)) {
      relatedFiles.push({
        path: filePath,
        exists: true,
        type: 'main'
      })
      seenPaths.add(filePath)
    }
    
    // Find related files based on naming convention
    const dir = dirname(filePath)
    const nameWithoutExt = basename(filePath, extname(filePath))
    
    extensions.forEach(ext => {
      const relatedPath = join(dir, nameWithoutExt + ext)
      if (!seenPaths.has(relatedPath)) {
        const exists = existsSync(relatedPath)
        relatedFiles.push({
          path: relatedPath,
          exists,
          type: getFileType(ext)
        })
        seenPaths.add(relatedPath)
      }
    })
    
    // Add explicitly provided additional paths
    additionalPaths.forEach(path => {
      if (!seenPaths.has(path)) {
        const exists = existsSync(path)
        relatedFiles.push({
          path,
          exists,
          type: getFileType(extname(path))
        })
        seenPaths.add(path)
      }
    })
    
    return {
      success: true,
      mainFile: filePath,
      relatedFiles
    }
    
  } catch (error) {
    return {
      success: false,
      mainFile: filePath,
      relatedFiles: [],
      error: `Error finding related files: ${error instanceof Error ? error.message : 'Unknown error'}`
    }
  }
}

function getFileType(extension: string): string {
  switch (extension.toLowerCase()) {
    case '.ts': return 'typescript'
    case '.html': return 'template'
    case '.scss': case '.css': return 'styles'
    case '.spec.ts': return 'test'
    default: return 'other'
  }
}
