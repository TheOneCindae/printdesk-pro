# 🖨️ PrintDesk Pro - 3D Print Management System

A full-stack web application for managing 3D print orders, pricing calculations, social media tracking, and team collaboration built with Next.js, React, Supabase, and deployed on Vercel.

## ✨ Features

- 📊 **Dashboard** - Revenue stats and past orders overview
- 🛒 **Order Management** - Create and track print orders with pricing
- 💰 **Pricing Calculator** - Dynamic pricing based on materials, time, and overhead
- 📸 **Social Media Integration** - Track Instagram posts
- 👥 **Team Collaboration** - Send invitations and manage team members
- 🔐 **Secure Authentication** - Supabase Auth with RLS
- 🌐 **Global Deployment** - Vercel edge functions

## 🛠️ Tech Stack

- **Frontend**: React 19, Next.js App Router, TanStack Query
- **Styling**: Tailwind CSS, Radix UI
- **Backend**: Next.js Server Actions
- **Database**: Supabase (PostgreSQL)
- **Deployment**: Vercel
- **Form Handling**: React Hook Form
- **UI Components**: Shadcn/ui

## 🚀 Quick Start

### Prerequisites

- Node.js 18+
- npm or yarn
- Supabase account
- Vercel account (optional for local dev)

### Installation

1. **Clone and Install**

```bash
npm install
```

2. **Setup Environment Variables**

```bash
cp .env.example .env.local
```

Update `.env.local` with your Supabase credentials:

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key
```

3. **Start Development Server**

```bash
npm run dev
```

Visit `http://localhost:3000`

## 📦 Available Scripts

```bash
npm run dev       # Start development server
npm run build     # Build for production  
npm start         # Run production server
npm run lint      # Run ESLint
npm run format    # Format code with Prettier
```

## 🔗 Server Actions & API

Business logic is handled via Next.js Server Actions located in `src/lib/`:

### Team Collaboration (`team-actions.ts`)

- `getMyTeams()` - Get user's teams
- `createTeam(data)` - Create new team
- `sendTeamInvitation(data)` - Send team invitation
- `acceptTeamInvitation(data)` - Accept invitation
- `getTeamMembers(data)` - Get team members

### Orders & Pricing

Order and pricing logic is handled client-side with Supabase queries. Add server actions as needed in `src/lib/`.

## 🗄️ Database Schema

### Tables

- `orders` - Print orders with specifications
- `pricing_rates` - Pricing configuration
- `teams` - Team/workspace management
- `team_members` - Team member assignments
- `team_invitations` - Pending team invitations

## 🔐 Authentication & Security

- Supabase Auth with JWT tokens
- Row Level Security (RLS) policies
- Service role for admin operations
- Public key for client-side auth

## 📝 Environment Variables

| Variable                          | Environment | Required | Notes                            |
| --------------------------------- | ----------- | -------- | -------------------------------- |
| `NEXT_PUBLIC_SUPABASE_URL`        | Client      | Yes      | Must have `NEXT_PUBLIC_` prefix  |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY`   | Client      | Yes      | Must have `NEXT_PUBLIC_` prefix  |
| `SUPABASE_SERVICE_ROLE_KEY`       | Server      | Yes      | Server-only, never exposed       |

## 🚀 Deployment

See [DEPLOYMENT_GUIDE.md](./DEPLOYMENT_GUIDE.md) for complete deployment instructions.

### Quick Deploy to Vercel

```bash
# 1. Push to GitHub
git add .
git commit -m "chore: ready for vercel"
git push

# 2. Import in Vercel
# Go to https://vercel.com/new and import your GitHub repo

# 3. Add environment variables in Vercel dashboard
# - NEXT_PUBLIC_SUPABASE_URL
# - NEXT_PUBLIC_SUPABASE_ANON_KEY  
# - SUPABASE_SERVICE_ROLE_KEY
```

# 4. Deploy
npx wrangler deploy --env production
```

## 📂 Project Structure

```
src/
├── components/        # React components
│   ├── ui/           # Shadcn UI components
│   ├── dashboard/    # Dashboard components
│   ├── orders/       # Order management
│   └── collaboration/# Team collaboration
├── routes/           # TanStack Router routes
│   ├── api/         # API endpoints
│   └── pages/       # Page routes
├── hooks/            # Custom React hooks
├── integrations/     # External integrations
│   └── supabase/    # Supabase setup
├── lib/              # Utilities
└── pages/            # Page components
```

## 🤝 Team Collaboration

### Invite Team Members

1. Go to Settings
2. Click "Invite Member"
3. Enter email and select role
4. Send invitation

### Accept Invitation

Members receive an email with an invitation link. Click the link to join the team.

### Manage Team

View and manage team members in Settings → Team Members

## 🐛 Troubleshooting

### Cannot connect to database

- Verify SUPABASE_URL and keys in .env.local
- Check Supabase project is active
- Ensure network access is allowed

### Authentication errors

- Clear browser localStorage
- Verify auth tokens are valid
- Check RLS policies are correct

### Deployment issues

- Ensure all secrets are set in Cloudflare
- Check wrangler.jsonc configuration
- Verify Node.js version compatibility

## 📚 Resources

- [Supabase Documentation](https://supabase.com/docs)
- [TanStack Router](https://tanstack.com/router/latest)
- [Cloudflare Workers](https://developers.cloudflare.com/workers/)
- [Tailwind CSS](https://tailwindcss.com/)

## 📄 License

MIT License - see LICENSE file for details

## 💡 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## 🆘 Support

For support, please create an issue in the GitHub repository.

---

**Made with ❤️ for the 3D printing community**
