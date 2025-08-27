import { z } from 'zod'
import type { ToolFn } from '../../types'
import { readFileSync, writeFileSync, existsSync } from 'fs'
import { join, dirname, basename, extname } from 'path'
import { diffLines } from 'diff'

export const angularFixerToolDefinition = {
  name: 'angular_fixer',
  parameters: z.object({
    filePath: z.string().describe('Path to the file with the error (e.g., example.component.html)'),
    errorMessage: z.string().describe('The strict template error message from Angular'),
    relatedPaths: z.array(z.string()).optional().describe('Optional array of related file paths (e.g., corresponding .ts file)'),
    applyFixes: z.boolean().optional().default(false).describe('Whether to automatically apply the fixes to files (default: false, just show preview)')
  }),
  description: 'Fix Angular strict template errors by analyzing the error and related files, then generating fixes. By default, shows preview with diffs for approval.',
}

type Args = z.infer<typeof angularFixerToolDefinition.parameters>

interface FileContent {
  path: string
  content: string
  exists: boolean
}

interface FixResult {
  success: boolean
  applied?: boolean
  fixes?: Array<{
    filePath: string
    originalContent: string
    fixedContent: string
    diff: string
    applied?: boolean
  }>
  error?: string
  preview?: string
}

// Helper function to find related Angular files
const findRelatedFiles = (mainFilePath: string, additionalPaths?: string[]): string[] => {
  const relatedFiles = new Set<string>()
  const dir = dirname(mainFilePath)
  const nameWithoutExt = basename(mainFilePath, extname(mainFilePath))
  
  // Standard Angular component file patterns
  const extensions = ['.ts', '.html', '.scss', '.css', '.spec.ts']
  
  extensions.forEach(ext => {
    const relatedPath = join(dir, nameWithoutExt + ext)
    if (existsSync(relatedPath)) {
      relatedFiles.add(relatedPath)
    }
  })
  
  // Add explicitly provided related paths
  if (additionalPaths) {
    additionalPaths.forEach(path => {
      if (existsSync(path)) {
        relatedFiles.add(path)
      }
    })
  }
  
  return Array.from(relatedFiles)
}

// Helper function to read file content safely
const readFileContent = (filePath: string): FileContent => {
  try {
    if (!existsSync(filePath)) {
      return { path: filePath, content: '', exists: false }
    }
    const content = readFileSync(filePath, 'utf-8')
    return { path: filePath, content, exists: true }
  } catch (error) {
    return { path: filePath, content: '', exists: false }
  }
}

// Helper function to generate diff
const generateDiff = (original: string, fixed: string, filePath: string): string => {
  const diff = diffLines(original, fixed)
  let diffString = `--- ${filePath} (original)\n+++ ${filePath} (fixed)\n`
  
  diff.forEach(part => {
    if (part.added) {
      diffString += part.value.split('\n').map(line => line ? `+ ${line}` : '').join('\n')
    } else if (part.removed) {
      diffString += part.value.split('\n').map(line => line ? `- ${line}` : '').join('\n')
    } else {
      diffString += part.value.split('\n').map(line => line ? `  ${line}` : '').join('\n')
    }
  })
  
  return diffString
}

// Main AI-powered fix generation function
const generateFixes = async (errorMessage: string, files: FileContent[]): Promise<FixResult> => {
  try {
    const { runLLM } = await import('../llm')
    
    const fixes = []
    
    // Find the main file with the error
    const mainFile = files.find(f => f.exists && (f.path.endsWith('.html') || f.path.endsWith('.ts')))
    
    if (!mainFile) {
      return {
        success: false,
        fixes: [],
        error: 'No valid Angular component files found to fix'
      }
    }
    
    // Prepare context for AI
    const fileContexts = files.filter(f => f.exists).map(f => 
      `File: ${f.path}\n\`\`\`\n${f.content}\n\`\`\``
    ).join('\n\n')
    
    const prompt = `You are an Angular expert helping to fix strict template compilation errors.
    
Error message: ${errorMessage}

File contexts:
${fileContexts}

Please analyze the error and provide a fix. Your response should be a JSON object with the following structure:
{
  "analysis": "Brief explanation of what's causing the error",
  "fixes": [
    {
      "filePath": "path/to/file.ts",
      "fixedContent": "complete fixed file content here"
    }
  ]
}

Focus on:
1. Adding missing property declarations to TypeScript components
2. Fixing template binding issues
3. Adding proper type annotations
4. Implementing missing methods or properties
5. Fixing import statements if needed

Only suggest changes that are necessary to fix the specific error. Preserve existing code structure and formatting.`

    try {
      const response = await runLLM({
        messages: [{ role: 'user', content: prompt }],
        temperature: 0.1,
        systemPrompt: 'You are an expert Angular developer. Analyze the error and provide precise fixes in JSON format.'
      })

      if (response.content) {
        // Try to parse the AI response as JSON
        const jsonMatch = response.content.match(/```json\s*([\s\S]*?)\s*```/) || 
                         response.content.match(/```\s*([\s\S]*?)\s*```/) ||
                         [null, response.content]
        
        if (jsonMatch && jsonMatch[1]) {
          const aiResult = JSON.parse(jsonMatch[1])
          
          if (aiResult.fixes && Array.isArray(aiResult.fixes)) {
            for (const fix of aiResult.fixes) {
              const originalFile = files.find(f => f.path === fix.filePath)
              if (originalFile && fix.fixedContent && fix.fixedContent !== originalFile.content) {
                const diff = generateDiff(originalFile.content, fix.fixedContent, fix.filePath)
                fixes.push({
                  filePath: fix.filePath,
                  originalContent: originalFile.content,
                  fixedContent: fix.fixedContent,
                  diff
                })
              }
            }
          }
        }
      }
    } catch (aiError) {
      console.warn('AI analysis failed, falling back to pattern matching:', aiError)
      
      // Fallback to basic pattern matching
      let fixedContent = mainFile.content
      
      // Common Angular strict template fixes
      if (errorMessage.includes('Property') && errorMessage.includes('does not exist on type')) {
        // Extract property name from error
        const propertyMatch = errorMessage.match(/Property '([^']+)' does not exist/)
        if (propertyMatch && mainFile.path.endsWith('.ts')) {
          const propertyName = propertyMatch[1]
          
          // Add property declaration to component class
          const classMatch = fixedContent.match(/export class \w+Component[^{]*{/)
          if (classMatch) {
            const insertPoint = fixedContent.indexOf(classMatch[0]) + classMatch[0].length
            const propertyDeclaration = `\n  ${propertyName}: any; // TODO: Define proper type\n`
            fixedContent = fixedContent.slice(0, insertPoint) + propertyDeclaration + fixedContent.slice(insertPoint)
          }
        }
      }
      
      // If content was modified, add to fixes
      if (fixedContent !== mainFile.content) {
        const diff = generateDiff(mainFile.content, fixedContent, mainFile.path)
        fixes.push({
          filePath: mainFile.path,
          originalContent: mainFile.content,
          fixedContent,
          diff
        })
      }
    }
    
    return {
      success: fixes.length > 0,
      fixes: fixes.length > 0 ? fixes : [],
      error: fixes.length === 0 ? 'No automatic fixes could be generated for this error' : undefined
    }
    
  } catch (error) {
    return {
      success: false,
      fixes: [],
      error: `Error generating fixes: ${error instanceof Error ? error.message : 'Unknown error'}`
    }
  }
}

// Helper function to apply fixes to files
const applyFixesToFiles = (fixes: FixResult['fixes']): boolean => {
  if (!fixes) return false
  
  try {
    for (const fix of fixes) {
      writeFileSync(fix.filePath, fix.fixedContent, 'utf-8')
      if (fix.applied !== undefined) {
        fix.applied = true
      }
    }
    return true
  } catch (error) {
    console.error('Error applying fixes:', error)
    return false
  }
}

// Helper function to generate preview text
const generatePreview = (fixes: FixResult['fixes']): string => {
  if (!fixes || fixes.length === 0) {
    return 'No fixes generated.'
  }
  
  let preview = `Found ${fixes.length} file(s) to fix:\n\n`
  
  fixes.forEach((fix, index) => {
    preview += `=== Fix ${index + 1}: ${fix.filePath} ===\n`
    preview += fix.diff
    preview += '\n\n'
  })
  
  preview += 'To apply these fixes, call the tool again with applyFixes: true'
  
  return preview
}

export const angularFixer: ToolFn<Args, FixResult> = async ({ toolArgs }) => {
  const { filePath, errorMessage, relatedPaths, applyFixes = false } = toolArgs
  
  try {
    // Find all related files
    const allRelatedPaths = findRelatedFiles(filePath, relatedPaths)
    
    // Read all file contents
    const files = allRelatedPaths.map(readFileContent)
    
    // Generate fixes using AI analysis
    const fixResult = await generateFixes(errorMessage, files)
    
    if (!fixResult.success || !fixResult.fixes || fixResult.fixes.length === 0) {
      return fixResult
    }
    
    // If applyFixes is true, write the changes to files
    if (applyFixes) {
      const applied = applyFixesToFiles(fixResult.fixes)
      return {
        ...fixResult,
        applied,
        error: applied ? undefined : 'Failed to apply some fixes to files'
      }
    }
    
    // Otherwise, just return preview
    return {
      ...fixResult,
      applied: false,
      preview: generatePreview(fixResult.fixes)
    }
    
  } catch (error) {
    return {
      success: false,
      fixes: [],
      error: `Error processing Angular error fix: ${error instanceof Error ? error.message : 'Unknown error'}`
    }
  }
}
