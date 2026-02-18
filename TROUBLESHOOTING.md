# Troubleshooting Guide

## Common Convex Errors

### Error: "Cannot find module './\_generated/server'"

**Cause:** Convex hasn't generated the type definitions yet.

**Solution:**

1. Make sure Convex is installed:

   ```bash
   bun install
   ```

2. Run Convex dev server to generate types:

   ```bash
   bunx convex dev
   ```

3. Wait for the message: "✓ Convex functions ready!"

4. The `./_generated` folder should now exist in your `convex` directory

5. Restart your TypeScript server in VS Code:
   - Press `Ctrl+Shift+P` (Windows) or `Cmd+Shift+P` (Mac)
   - Type "TypeScript: Restart TS Server"
   - Press Enter

### Error: "Could not find a declaration file for module 'convex/server'"

**Cause:** TypeScript module resolution issue with Convex package exports.

**Solutions:**

**Option 1: Skip lib check (Recommended)**
This is already enabled in `tsconfig.json`:

```json
{
  "compilerOptions": {
    "skipLibCheck": true
  }
}
```

**Option 2: Restart TypeScript Server**

- In VS Code: `Ctrl+Shift+P` → "TypeScript: Restart TS Server"

**Option 3: Clear TypeScript cache**

```bash
# Delete TypeScript build info
rm -rf .next
rm -rf node_modules/.cache

# Reinstall
bun install
```

**Option 4: Use Node.js instead of Bun for type checking**
If the issue persists, you can use Node.js just for type checking while still using Bun for everything else:

```bash
# Install dependencies with Bun (fast)
bun install

# Run Convex with Bun
bunx convex dev

# Run dev server with Bun
bun dev

# But use npx for type checking if needed
npx tsc --noEmit
```

### Error: "Parameter 'ctx' implicitly has an 'any' type"

**Cause:** This happens when the generated Convex types are not available yet.

**Solution:**

1. Run `bunx convex dev` first
2. Wait for types to be generated
3. Restart TypeScript server

### Module Resolution Errors with Bun

If you see consistent module resolution errors with Bun, you have two options:

**Option A: Use Bun for runtime, Node for dev tools**

```bash
# Use Bun for fast installation
bun install

# Use npx for Convex (more stable types)
npx convex dev

# Use Bun for Next.js (fast)
bun dev
```

**Option B: Stick with Bun completely**

```bash
# Just ignore TypeScript errors temporarily
bunx convex dev  # This will work despite TS errors
bun dev          # This will work too
```

The application will run fine even with these TypeScript warnings - they're mostly type checking issues, not runtime errors.

## Convex Setup Issues

### First Time Setup

If this is your first time running the project:

1. **Install dependencies:**

   ```bash
   bun install
   ```

2. **Initialize Convex:**

   ```bash
   bunx convex dev
   ```

   You'll be prompted to:
   - Log in to Convex (or create account)
   - Create a new project or link existing one
   - This generates `.env.local` with your Convex URL

3. **Check `.env.local` exists:**

   ```bash
   cat .env.local
   ```

   Should contain:

   ```
   NEXT_PUBLIC_CONVEX_URL=https://your-deployment.convex.cloud
   ```

4. **Add other environment variables:**

   ```bash
   BETTER_AUTH_SECRET=your-secret-here
   BETTER_AUTH_URL=http://localhost:3000
   ```

5. **Start Next.js:**
   ```bash
   bun dev
   ```

## Build Errors

### "Module not found" errors during build

**Solution:**

```bash
# Clean everything
rm -rf .next
rm -rf node_modules
rm -rf convex/_generated

# Reinstall
bun install

# Regenerate Convex types
bunx convex dev

# In another terminal, try building
bun run build
```

## Development Workflow

### Recommended Terminal Setup

**Terminal 1 - Convex (keep running):**

```bash
bunx convex dev
```

**Terminal 2 - Next.js Dev Server:**

```bash
bun dev
```

### VS Code Setup

Add to `.vscode/settings.json`:

```json
{
  "typescript.tsdk": "node_modules/typescript/lib",
  "typescript.enablePromptUseWorkspaceTsdk": true
}
```

## Performance Issues

### Slow Type Checking

If TypeScript is slow in VS Code:

1. **Disable automatic type checking:**
   - VS Code Settings → Search "typescript validate"
   - Uncheck "JavaScript › Validate: Enable"
   - Uncheck "TypeScript › Validate: Enable"

2. **Run type checking manually:**
   ```bash
   bunx tsc --noEmit
   ```

## Still Having Issues?

### Check Versions

```bash
# Check Bun version
bun --version  # Should be 1.0.0+

# Check if Convex is installed
bun pm ls convex

# Check Node version (for fallback)
node --version  # Should be 18+
```

### Clean Slate

Start completely fresh:

```bash
# Remove everything
rm -rf node_modules
rm -rf .next
rm -rf convex/_generated
rm -rf bun.lockb

# Reinstall
bun install

# Restart Convex
bunx convex dev

# In new terminal
bun dev
```

### Use npm as fallback

If Bun continues to have issues with Convex types:

```bash
# Use npm for everything
npm install
npx convex dev  # In one terminal
npm run dev     # In another terminal
```

The application itself is compatible with both Bun and npm/Node.js.

## Quick Fixes Checklist

- [ ] `bun install` completed successfully
- [ ] `bunx convex dev` is running
- [ ] `.env.local` file exists with `NEXT_PUBLIC_CONVEX_URL`
- [ ] `convex/_generated` folder exists
- [ ] TypeScript server restarted in VS Code
- [ ] `bun dev` is running
- [ ] Browser can access http://localhost:3000

If all checked, the app should be working despite any TypeScript warnings in the editor.
