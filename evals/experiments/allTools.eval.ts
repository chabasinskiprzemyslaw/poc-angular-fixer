import { runEval } from '../evalTools'
import { runLLM } from '../../src/llm'
import { ToolCallMatch } from '../scorers'
import { readFileToolDefinition } from '../../src/tools/readFile'
import { writeFileToolDefinition } from '../../src/tools/writeFile'
import { findRelatedFilesToolDefinition } from '../../src/tools/findRelatedFiles'
import { angularAnalyzerToolDefinition } from '../../src/tools/angularAnalyzer'

const createToolCallMessage = (toolName: string) => ({
  role: 'assistant',
  tool_calls: [
    {
      type: 'function',
      function: { name: toolName },
    },
  ],
})

const allTools = [
  readFileToolDefinition,
  writeFileToolDefinition,
  findRelatedFilesToolDefinition,
  angularAnalyzerToolDefinition,
]

runEval('allTools', {
  task: (input) =>
    runLLM({
      messages: [{ role: 'user', content: input }],
      tools: allTools,
    }),
  data: [
    {
      input: 'read the file src/user.component.ts',
      expected: createToolCallMessage(readFileToolDefinition.name),
    },
    {
      input: 'write this content to a file called test.ts',
      expected: createToolCallMessage(writeFileToolDefinition.name),
    },
    {
      input: 'find all related files for user.component.html',
      expected: createToolCallMessage(findRelatedFilesToolDefinition.name),
    },
    {
      input: 'analyze this Angular error: Property userName does not exist on type UserComponent',
      expected: createToolCallMessage(angularAnalyzerToolDefinition.name),
    },
  ],
  scorers: [ToolCallMatch],
})
