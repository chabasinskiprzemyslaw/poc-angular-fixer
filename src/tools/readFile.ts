import { z } from 'zod'
import type { ToolFn } from '../../types'
import { readFileSync, existsSync } from 'fs'

export const readFileToolDefinition = {
  name: 'read_file',
  parameters: z.object({
    filePath: z.string().describe('Path to the file to read'),
  }),
  description: 'Read the contents of a file from the filesystem',
}

type Args = z.infer<typeof readFileToolDefinition.parameters>

interface ReadFileResult {
  success: boolean
  content?: string
  exists: boolean
  filePath: string
  error?: string
}

export const readFile: ToolFn<Args, ReadFileResult> = async ({ toolArgs }) => {
  const { filePath } = toolArgs
  
  try {
    if (!existsSync(filePath)) {
      return {
        success: false,
        exists: false,
        filePath,
        error: `File does not exist: ${filePath}`
      }
    }
    
    const content = readFileSync(filePath, 'utf-8')
    
    return {
      success: true,
      exists: true,
      filePath,
      content
    }
    
  } catch (error) {
    return {
      success: false,
      exists: existsSync(filePath),
      filePath,
      error: `Error reading file: ${error instanceof Error ? error.message : 'Unknown error'}`
    }
  }
}
