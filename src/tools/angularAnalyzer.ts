import { z } from 'zod'
import type { ToolFn } from '../../types'
import { diffLines } from 'diff'

export const angularAnalyzerToolDefinition = {
  name: 'angular_analyzer',
  parameters: z.object({
    errorMessage: z.string().describe('The Angular strict template error message'),
    files: z.array(z.object({
      path: z.string(),
      content: z.string()
    })).describe('Array of file objects with path and content to analyze'),
  }),
  description: 'Analyze Angular strict template errors and generate fixes for the provided files',
}

type Args = z.infer<typeof angularAnalyzerToolDefinition.parameters>

interface AnalysisResult {
  success: boolean
  analysis?: string
  fixes: Array<{
    filePath: string
    originalContent: string
    fixedContent: string
    diff: string
    reasoning: string
  }>
  error?: string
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

// AI-powered analysis function
const analyzeWithAI = async (errorMessage: string, files: Args['files']): Promise<AnalysisResult> => {
  try {
    const { runLLM } = await import('../llm')
    
    // Prepare context for AI
    const fileContexts = files.map(f => 
      `File: ${f.path}\n\`\`\`\n${f.content}\n\`\`\``
    ).join('\n\n')
    
    const prompt = `You are an Angular expert analyzing strict template compilation errors.
    
Error message: ${errorMessage}

File contexts:
${fileContexts}

Please analyze the error and provide fixes. Your response should be a JSON object with this structure:
{
  "analysis": "Brief explanation of what's causing the error",
  "fixes": [
    {
      "filePath": "path/to/file.ts",
      "fixedContent": "complete fixed file content here",
      "reasoning": "explanation of why this fix solves the error"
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

    const response = await runLLM({
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.1,
      systemPrompt: 'You are an expert Angular developer. Analyze errors and provide precise fixes in JSON format.'
    })

    if (response.content) {
      // Try to parse the AI response as JSON
      const jsonMatch = response.content.match(/```json\s*([\s\S]*?)\s*```/) || 
                       response.content.match(/```\s*([\s\S]*?)\s*```/) ||
                       [null, response.content]
      
      if (jsonMatch && jsonMatch[1]) {
        const aiResult = JSON.parse(jsonMatch[1])
        
        const fixes = []
        if (aiResult.fixes && Array.isArray(aiResult.fixes)) {
          for (const fix of aiResult.fixes) {
            const originalFile = files.find(f => f.path === fix.filePath)
            if (originalFile && fix.fixedContent && fix.fixedContent !== originalFile.content) {
              const diff = generateDiff(originalFile.content, fix.fixedContent, fix.filePath)
              fixes.push({
                filePath: fix.filePath,
                originalContent: originalFile.content,
                fixedContent: fix.fixedContent,
                diff,
                reasoning: fix.reasoning || 'AI-generated fix'
              })
            }
          }
        }
        
        return {
          success: true,
          analysis: aiResult.analysis,
          fixes
        }
      }
    }
    
    throw new Error('Could not parse AI response')
    
  } catch (aiError) {
    console.warn('AI analysis failed, falling back to pattern matching:', aiError)
    return analyzeWithPatterns(errorMessage, files)
  }
}

// Fallback pattern matching analysis
const analyzeWithPatterns = (errorMessage: string, files: Args['files']): AnalysisResult => {
  const fixes = []
  
  // Find the main TypeScript file
  const tsFile = files.find(f => f.path.endsWith('.ts') && !f.path.endsWith('.spec.ts'))
  
  if (!tsFile) {
    return {
      success: false,
      fixes: [],
      error: 'No TypeScript component file found for pattern matching'
    }
  }
  
  let fixedContent = tsFile.content
  let reasoning = ''
  
  // Common Angular strict template fixes
  if (errorMessage.includes('Property') && errorMessage.includes('does not exist on type')) {
    // Extract property name from error
    const propertyMatch = errorMessage.match(/Property '([^']+)' does not exist/)
    if (propertyMatch) {
      const propertyName = propertyMatch[1]
      
      // Add property declaration to component class
      const classMatch = fixedContent.match(/export class \w+Component[^{]*{/)
      if (classMatch) {
        const insertPoint = fixedContent.indexOf(classMatch[0]) + classMatch[0].length
        const propertyDeclaration = `\n  ${propertyName}: any; // TODO: Define proper type\n`
        fixedContent = fixedContent.slice(0, insertPoint) + propertyDeclaration + fixedContent.slice(insertPoint)
        reasoning = `Added missing property '${propertyName}' to component class`
      }
    }
  }
  
  // If content was modified, add to fixes
  if (fixedContent !== tsFile.content) {
    const diff = generateDiff(tsFile.content, fixedContent, tsFile.path)
    fixes.push({
      filePath: tsFile.path,
      originalContent: tsFile.content,
      fixedContent,
      diff,
      reasoning
    })
  }
  
  return {
    success: fixes.length > 0,
    analysis: `Pattern matching analysis: ${reasoning || 'No patterns matched this error'}`,
    fixes
  }
}

export const angularAnalyzer: ToolFn<Args, AnalysisResult> = async ({ toolArgs }) => {
  const { errorMessage, files } = toolArgs
  
  try {
    if (!files || files.length === 0) {
      return {
        success: false,
        fixes: [],
        error: 'No files provided for analysis'
      }
    }
    
    // Try AI analysis first, with pattern matching fallback
    const result = await analyzeWithAI(errorMessage, files)
    
    return result
    
  } catch (error) {
    return {
      success: false,
      fixes: [],
      error: `Error analyzing Angular error: ${error instanceof Error ? error.message : 'Unknown error'}`
    }
  }
}
