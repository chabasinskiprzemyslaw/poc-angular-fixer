import { readFileToolDefinition } from './readFile'
import { writeFileToolDefinition } from './writeFile'
import { findRelatedFilesToolDefinition } from './findRelatedFiles'
import { angularAnalyzerToolDefinition } from './angularAnalyzer'
import { angularFixerToolDefinition } from './angularFixer'

export const tools = [
  readFileToolDefinition,
  writeFileToolDefinition,
  findRelatedFilesToolDefinition,
  angularAnalyzerToolDefinition,
  angularFixerToolDefinition,
]
