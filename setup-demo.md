# Quick Demo Setup

## 1. Set Your OpenAI API Key

Create a `.env` file in the project root:

```bash
# On Windows (PowerShell):
echo "OPENAI_API_KEY=your_openai_key_here" | Out-File -FilePath .env -Encoding utf8

# On Mac/Linux:
echo "OPENAI_API_KEY=your_openai_key_here" > .env
```

Replace `your_openai_key_here` with your actual OpenAI API key from https://platform.openai.com/api-keys

## 2. Start the Agent

```bash
npm start
```

## 3. Test the Angular Fixer

Try this command to test the orchestrated workflow:

```
Fix this Angular error: Property 'userName' does not exist on type 'UserComponent' in examples/angular-errors/user.component.html
```

The agent should:
1. ✅ Find related files (user.component.ts, .html, .scss)
2. ✅ Read each file to understand the current state
3. ✅ Analyze the error and generate appropriate fixes
4. ✅ Show you exactly what it wants to change
5. ✅ Wait for your approval before writing any files

## 4. Approve Changes

When the agent shows you the proposed fixes, respond with:
```
Yes, apply these fixes
```

## 5. Verify Results

The agent should successfully add the missing `userName` property (and others) to the component file, fixing the strict template error.

---

**This demonstrates a production-ready AI coding assistant that:**
- Uses orchestrated tools instead of monolithic functions
- Maintains human oversight for all file modifications  
- Provides transparency into its decision-making process
- Applies real Angular development best practices
