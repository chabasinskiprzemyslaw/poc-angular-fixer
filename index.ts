import 'dotenv/config'
import { runAgent } from './src/agent'
import { tools } from './src/tools'
import readline from 'readline'

// Create interactive interface
const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
})

console.log('\n🤖 Angular Fixer Agent - Interactive Demo')
console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━')
console.log('This agent can help fix Angular strict template errors using orchestrated tools.')
console.log('\n💡 Try this example:')
console.log('Fix this Angular error: Property \'userName\' does not exist on type \'UserComponent\' in examples/angular-errors/user.component.html')
console.log('\n📁 Available example files:')
console.log('- examples/angular-errors/user.component.*')
console.log('- examples/angular-errors/product.component.*')
console.log('\nType "exit" to quit.\n')

async function startChat() {
  while (true) {
    const userMessage = await new Promise<string>((resolve) => {
      rl.question('👤 You: ', resolve)
    })

    if (userMessage.toLowerCase().trim() === 'exit') {
      console.log('\n👋 Goodbye!')
      rl.close()
      process.exit(0)
    }

    if (!userMessage.trim()) {
      console.log('Please enter a message or type "exit" to quit.')
      continue
    }

    try {
      await runAgent({ userMessage, tools })
    } catch (error) {
      console.error('\n❌ Error:', error instanceof Error ? error.message : 'Unknown error')
      console.log('Please try again or type "exit" to quit.\n')
    }
  }
}

startChat().catch(console.error)
