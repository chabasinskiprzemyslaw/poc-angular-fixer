import { z } from 'zod'
import type { ToolFn } from '../../types'
import { writeFileSync, existsSync } from 'fs'

export const writeFileToolDefinition = {
  name: 'write_file',
  parameters: z.object({
    filePath: z.string().describe('Path to the file to write'),
    content: z.string().describe('Content to write to the file'),
    backup: z.boolean().optional().default(true).describe('Whether to create a backup of existing file (default: true)'),
  }),
  description: 'Write content to a file on the filesystem. Creates backup by default if file exists.',
}

type Args = z.infer<typeof writeFileToolDefinition.parameters>

interface WriteFileResult {
  success: boolean
  filePath: string
  backupPath?: string
  existedBefore: boolean
  error?: string
}

export const writeFile: ToolFn<Args, WriteFileResult> = async ({ toolArgs }) => {
  const { filePath, content, backup = true } = toolArgs
  
  try {
    const existedBefore = existsSync(filePath)
    let backupPath: string | undefined
    
    // Create backup if file exists and backup is requested
    if (existedBefore && backup) {
      backupPath = `${filePath}.backup.${Date.now()}`
      const originalContent = require('fs').readFileSync(filePath, 'utf-8')
      writeFileSync(backupPath, originalContent, 'utf-8')
    }
    
    writeFileSync(filePath, content, 'utf-8')
    
    return {
      success: true,
      filePath,
      backupPath,
      existedBefore
    }
    
  } catch (error) {
    return {
      success: false,
      filePath,
      existedBefore: existsSync(filePath),
      error: `Error writing file: ${error instanceof Error ? error.message : 'Unknown error'}`
    }
  }
}
