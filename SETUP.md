# Quick Setup Guide for Tiny HRMS

Follow these steps to get the application running locally in under 10 minutes.

**⚡ Using Bun for Superior Performance:**
This project is optimized for [Bun](https://bun.sh), an all-in-one JavaScript runtime that's significantly faster than Node.js for package management and script execution. Bun provides:

- 🚀 **2-10x faster** package installation
- ⚡ **Faster** script execution and bundling
- 🔄 Built-in TypeScript support
- 📦 npm/yarn/pnpm compatibility

## Prerequisites

Make sure you have:

- Bun 1.0+ installed (get it from [bun.sh](https://bun.sh))
- A Convex account (free tier available at convex.dev)

**Install Bun (if not already installed):**

Windows (PowerShell):

```powershell
powershell -c "irm bun.sh/install.ps1|iex"
```

macOS/Linux:

```bash
curl -fsSL https://bun.sh/install | bash
```

**Verify Bun installation:**

```bash
bun --version
```

You should see version 1.0.0 or higher.

## Step-by-Step Setup

### 1. Install Dependencies

```bash
bun install
```

This will install all required packages including Next.js, Convex, Better Auth, and UI components.

**Why Bun?** Bun is significantly faster than npm/yarn/pnpm for installing packages and running scripts.

### 2. Initialize Convex

Run the Convex development server:

```bash
bunx convex dev
```

**What happens:**

- You'll be prompted to log in to Convex (or create an account)
- A new project will be created (or you can link to existing)
- Your `NEXT_PUBLIC_CONVEX_URL` will be automatically added to `.env.local`
- The database schema will be deployed
- Convex dev server starts watching for changes

**Keep this terminal running** - it auto-deploys schema changes.

### 3. Set up Environment Variables

The Convex CLI creates `.env.local` automatically. Add the remaining variables:

```bash
# Already added by Convex CLI:
# NEXT_PUBLIC_CONVEX_URL=https://your-deployment.convex.cloud

# Add these manually:
BETTER_AUTH_SECRET=your-random-secret-key-here
BETTER_AUTH_URL=http://localhost:3000

# Optional - for Google OAuth:
# GOOGLE_CLIENT_ID=
# GOOGLE_CLIENT_SECRET=
```

**Generate a secret key:**

```bash
openssl rand -base64 32
```

### 4. Start the Development Server

In a **new terminal** (keep Convex dev running):

```bash
bun dev
```

### 5. Access the Application

Open [http://localhost:3000](http://localhost:3000)

You should see the landing page!

## First-Time Setup

### Create Your Admin Account

1. Click "Get Started" or navigate to `/signup`
2. Fill in your details:
   - Name: Your Name
   - Email: admin@company.com
   - Password: (min 8 characters)
3. Click "Create Account"
4. You'll be redirected to the dashboard

### Explore the Dashboard

Your dashboard is ready with:

- 📊 Dashboard - Overview and stats
- 👥 Employees - Employee management
- 💼 Recruitment - Job postings and applicants
- 🕐 Attendance - Time tracking
- 📄 Leaves - Leave management
- 💳 Expenses - Expense claims
- 📈 Performance - Goals and appraisals
- 💰 Payroll - Salary and payslips
- 📊 Reports - Analytics

## Adding Sample Data

### Manual Setup

1. **Create a Department:**
   - Go to `/dashboard/employees`
   - This module will need departments defined in Convex dashboard

2. **Add Employees:**
   - Use the "Add Employee" button
   - Fill in employee details
   - Assign department and salary structure

### Using Convex Dashboard

1. Open the Convex dashboard: https://dashboard.convex.dev
2. Select your project
3. Go to "Data" tab
4. Manually insert records into tables:
   - `departments`
   - `leaveTypes`
   - `expenseCategories`
   - `salaryStructures`

## Common Issues & Solutions

### Issue: "NEXT_PUBLIC_CONVEX_URL is not defined"

**Solution:**

- Make sure `bunx convex dev` is running
- Check `.env.local` exists and has the Convex URL
- Restart the Next.js dev server (`bun dev`)

### Issue: "Better Auth error"

**Solution:**

- Verify `BETTER_AUTH_SECRET` is set in `.env.local`
- Make sure it's a strong random string (use `openssl rand -base64 32`)

### Issue: Can't see data in dashboard

**Solution:**

- Convex dev server must be running
- Check Convex dashboard to verify schema is deployed
- Open browser console to check for errors

### Issue: bun install fails

**Solution:**

```bash
# Clear cache and reinstall
rm -rf node_modules bun.lockb
bun install
```

## Development Workflow

### Running Both Servers Simultaneously

You can run both Convex and Next.js dev servers in separate terminals:

**Terminal 1 - Convex:**

```bash
bunx convex dev
```

**Terminal 2 - Next.js:**

```bash
bun dev
```

**Pro Tip:** Use a terminal multiplexer like tmux, or use VS Code's split terminal feature.

### Alternative: Run Convex as a Script

You can also run Convex using the npm script:

```bash
bun run convex
```

### Making Schema Changes

1. Edit `convex/schema.ts`
2. Convex dev automatically detects and deploys changes
3. Types are regenerated in `convex/_generated/`
4. Restart Next.js dev server to pick up new types

### Adding New Queries/Mutations

1. Create/edit files in `convex/` directory
2. Export queries with `query({ ... })`
3. Export mutations with `mutation({ ... })`
4. Use in React: `useQuery(api.module.functionName)`

### Creating New Pages

1. Add page in `app/(dashboard)/module/page.tsx`
2. Update navigation in `components/layout/dashboard-layout.tsx`
3. Create necessary UI components

## Next Steps

1. **Customize the Schema:**
   - Add custom fields to `convex/schema.ts`
   - Add company-specific data

2. **Configure Modules:**
   - Set up leave types
   - Create expense categories
   - Define salary structures
   - Add holiday calendar

3. **Invite Team Members:**
   - Share signup link
   - Assign roles and permissions

4. **Explore Features:**
   - Try attendance clock-in/out
   - Apply for leave
   - Submit expense claims
   - View reports

## Production Deployment

When ready to deploy:

1. **Deploy Convex:**

   ```bash
   bunx convex deploy
   ```

2. **Deploy to Vercel:**
   - Push code to GitHub
   - Import repository on Vercel
   - Add environment variables
   - Deploy!

3. **Update Environment Variables:**
   - Use production Convex URL
   - Update `BETTER_AUTH_URL` to your domain
   - Add any OAuth credentials

## Resources

- [Bun Documentation](https://bun.sh/docs)
- [Convex Documentation](https://docs.convex.dev)
- [Next.js Documentation](https://nextjs.org/docs)
- [Better Auth Documentation](https://www.better-auth.com/docs)
- [shadcn/ui Documentation](https://ui.shadcn.com)

## Why Bun?

**Performance Benefits:**

- ⚡ **Installation**: Up to 10x faster than npm
- 🚀 **Execution**: Faster script running and bundling
- 💾 **Disk Space**: More efficient package storage
- 🔄 **Compatibility**: Drop-in replacement for npm/yarn/pnpm

**Developer Experience:**

- Built-in TypeScript support (no ts-node needed)
- Native ESM and CommonJS support
- Fast test runner built-in
- Hot reloading and watch mode

**Note:** All Bun commands (`bun`, `bunx`) are backward compatible with npm commands. If you encounter any issues specific to Bun, you can always fall back to npm.

## Support

If you encounter issues:

1. Check the Convex dev server logs
2. Check browser console for errors
3. Verify all environment variables are set
4. Review the Convex dashboard for data

---

**Happy building! 🚀**
