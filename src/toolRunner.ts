import type OpenAI from 'openai'
import { readFile, readFileToolDefinition } from './tools/readFile'
import { writeFile, writeFileToolDefinition } from './tools/writeFile'
import { findRelatedFiles, findRelatedFilesToolDefinition } from './tools/findRelatedFiles'
import { angularAnalyzer, angularAnalyzerToolDefinition } from './tools/angularAnalyzer'
import { angularFixer, angularFixerToolDefinition } from './tools/angularFixer'

export const runTool = async (
  toolCall: OpenAI.Chat.Completions.ChatCompletionMessageToolCall,
  userMessage: string
): Promise<string> => {
  const input = {
    userMessage,
    toolArgs: JSON.parse(toolCall.function.arguments || '{}'),
  }

  let result: any

  switch (toolCall.function.name) {
    case readFileToolDefinition.name:
      result = await readFile(input)
      break

    case writeFileToolDefinition.name:
      result = await writeFile(input)
      break

    case findRelatedFilesToolDefinition.name:
      result = await findRelatedFiles(input)
      break

    case angularAnalyzerToolDefinition.name:
      result = await angularAnalyzer(input)
      break

    case angularFixerToolDefinition.name:
      result = await angularFixer(input)
      break

    default:
      return `Never run this tool: ${toolCall.function.name} again, or else!`
  }

  // Ensure the result is always a string
  if (typeof result === 'string') {
    return result
  }
  
  // For objects like FixResult, serialize to JSON string
  return JSON.stringify(result, null, 2)
}
