# Next.js Migration Complete

This project has been successfully migrated from **TanStack Start + Cloudflare Workers** to **Next.js App Router + Vercel**.

## What Changed

### Removed

- ❌ Cloudflare Workers setup (`wrangler.jsonc`, `src/server.ts`, `src/start.ts`)
- ❌ TanStack Router file-based routing (`src/routes/*`)
- ❌ Vite build config
- ❌ TanStack Start server-side rendering
- ❌ `useServerFn` hooks (replaced with Server Actions)

### Added

- ✅ Next.js 15 App Router (`src/app/*`)
- ✅ Server Actions for backend logic
- ✅ Vercel deployment config (`vercel.json`)
- ✅ Next.js config (`next.config.ts`)
- ✅ Updated TypeScript config for Next.js

### Migrated

- ✅ All UI components, hooks, and utilities
- ✅ Supabase integration (updated env vars)
- ✅ Team collaboration features (now using Server Actions)
- ✅ Page layouts and styling

## Files to Delete

These old files are no longer used and can be deleted:

```bash
# Cloudflare / Vite related
rm wrangler.jsonc
rm vite.config.ts
rm src/server.ts
rm src/start.ts
rm vite-env.d.ts
rm -rf src/routes
rm -rf api/

# Old build outputs
rm -rf dist/
```

## Environment Variables

Update your `.env.local` with Next.js conventions:

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key
```

Note: Use `NEXT_PUBLIC_` prefix for client-side variables only.

## Running Locally

```bash
# Install deps
npm install

# Dev server
npm run dev

# Build
npm run build

# Start production server
npm start
```

## Deployment to Vercel

1. **Push to GitHub**:

   ```bash
   git add .
   git commit -m "chore: migrate to Next.js"
   git push
   ```

2. **Import in Vercel**:
   - Go to https://vercel.com/new
   - Import your GitHub repository
   - Vercel will auto-detect Next.js

3. **Add Environment Variables**:
   - In Vercel project settings → Environment Variables
   - Add:
     - `NEXT_PUBLIC_SUPABASE_URL`
     - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
     - `SUPABASE_SERVICE_ROLE_KEY`

4. **Deploy**:
   - Push to your main/production branch
   - Vercel builds and deploys automatically

## API Routes

Server functions have been replaced with Next.js Server Actions:

### Old (TanStack)

```tsx
const sendTeamInvitationFn = useServerFn(sendTeamInvitation);
await sendTeamInvitationFn({ data: { teamId, email, role } });
```

### New (Next.js)

```tsx
import { sendTeamInvitation } from "@/lib/team-actions";
// In a Client Component:
await sendTeamInvitation({ teamId, email, role });
```

Server Actions are located in `src/lib/team-actions.ts` and marked with `'use server'`.

## Routing

Routes now follow Next.js conventions:

| Old (TanStack)      | New (Next.js)                            |
| ------------------- | ---------------------------------------- |
| `/dashboard`        | `src/app/(dashboard)/dashboard/page.tsx` |
| `/orders`           | `src/app/(dashboard)/orders/page.tsx`    |
| `/api/teams`        | `src/app/api/teams/route.ts`             |
| `/api/teams/invite` | `src/app/api/teams/invite/route.ts`      |

Pages are grouped under `(dashboard)` layout which includes the AppShell navigation.

## Testing

```bash
# Build locally (verify no errors)
npm run build

# Run locally
npm run dev

# Visit http://localhost:3000
```

## Next Steps

1. ✅ Install dependencies: `npm install`
2. ✅ Test locally: `npm run dev`
3. ✅ Deploy to Vercel
4. 🔄 Delete old files (listed above)
5. 🧪 Test all features on production

---

**Questions?** Check the updated README.md or the Next.js docs at https://nextjs.org/docs.
