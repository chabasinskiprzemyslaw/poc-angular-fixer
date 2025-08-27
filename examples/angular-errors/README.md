# Angular Strict Template Error Examples

This directory contains example Angular components with intentional strict template compilation errors for demonstrating the Angular fixer agent.

## Available Examples

### 1. User Component (`user.component.*`)
**Error Types:**
- Missing property declarations (`userName`, `userAge`, `isActive`)
- Missing method implementations (`getUserInfo()`, `sendEmail()`)
- Property access in template without component definition

**Demo Command:**
```
"Fix this Angular error: Property 'userName' does not exist on type 'UserComponent' in examples/angular-errors/user.component.html"
```

### 2. Product Component (`product.component.*`)
**Error Types:**
- Missing object properties (`product`, `products`, `selectedProduct`)
- Missing method implementations (`addToCart()`, `formatPrice()`)
- Complex template bindings with multiple missing dependencies
- NgFor loops with missing array properties

**Demo Command:**
```
"Fix this Angular error: Property 'product' does not exist on type 'ProductComponent' in examples/angular-errors/product.component.html"
```

## Expected Agent Workflow

When you provide an error message, the agent should:

1. **Use `find_related_files`** to discover all component files
2. **Use `read_file`** to examine each file's current content
3. **Use `angular_analyzer`** to analyze the error and generate fixes
4. **Present analysis** showing what's missing and why
5. **Show diffs** of proposed changes
6. **Wait for approval** before using `write_file`

## Testing the Agent

1. Start the agent: `npm start`
2. Provide an Angular error message referencing one of these files
3. Watch the agent systematically work through the problem
4. Review the proposed fixes and approve/reject them

## Example Interaction

```
User: "Fix this Angular error: Property 'userName' does not exist on type 'UserComponent' in examples/angular-errors/user.component.html"

Agent: I'll help you fix this Angular strict template error. Let me start by finding the related files and understanding the current state.

[Uses find_related_files...]
[Uses read_file for each discovered file...]
[Uses angular_analyzer to generate fixes...]

Agent: I found the issue! The template is trying to access 'userName' but it's not declared in the UserComponent class. Here's what I can fix:

[Shows detailed analysis and diffs...]

Agent: Would you like me to apply these fixes?

User: "Yes, apply the fixes"

[Agent uses write_file with approval...]
```

This demonstrates the agent's ability to understand Angular errors, analyze codebases, and safely apply fixes with human oversight.
