# Clarify Bill

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/bilbywilby/clarifybill-privacy-first-medical-billing-transparency-tool)

A modern full-stack application built on Cloudflare Workers and Pages, featuring a React frontend with shadcn/ui components and a Hono-powered API backend. Designed for rapid development, seamless deployment, and scalability.

## Features

- **Full-Stack Ready**: React 18 frontend with Vite bundling and Cloudflare Workers backend using Hono.
- **Modern UI**: shadcn/ui components, Tailwind CSS with custom design system, dark mode support.
- **State Management**: TanStack Query for data fetching, Zustand for client state.
- **Developer Experience**: Hot reload, TypeScript, ESLint, auto-deploy to Cloudflare.
- **Responsive Design**: Mobile-first, sidebar layout, animations, and glassmorphism effects.
- **API Routes**: Pre-configured CORS, logging, health checks, and error handling in `worker/userRoutes.ts`.
- **Theme System**: Automatic dark/light mode with persistence.
- **Error Reporting**: Built-in client-side error reporting to API.

## Tech Stack

- **Frontend**: React 18, Vite 6, TypeScript, Tailwind CSS 3, shadcn/ui, Lucide React icons, Framer Motion, Sonner toasts, React Router.
- **Backend**: Cloudflare Workers, Hono 4, TypeScript.
- **Data & State**: TanStack Query 5, Zustand 5, React Hook Form, Zod validation.
- **UI Primitives**: Radix UI, Class Variance Authority (CVA), Tailwind Merge.
- **Utilities**: Immer, Date-fns, Recharts, Embla Carousel.
- **Dev Tools**: Bun, Wrangler, ESLint 9, Cloudflare Vite plugin.

## Quick Start

### Prerequisites

- [Bun](https://bun.sh/) installed (recommended package manager).
- [Cloudflare CLI (Wrangler)](https://developers.cloudflare.com/workers/wrangler/install-and-update/) for deployment.
- Cloudflare account with Workers/Pages enabled.

### Installation

1. Clone the repository.
2. Install dependencies:

   ```bash
   bun install
   ```

3. Generate Worker type definitions:

   ```bash
   bun cf-typegen
   ```

### Development

- Start the development server:

  ```bash
  bun dev
  ```

  The app will be available at `http://localhost:3000` (or configured `PORT`).

- Backend API routes are available at `/api/*` with CORS enabled.

- Edit frontend in `src/`, backend routes in `worker/userRoutes.ts`.

### Build for Production

```bash
bun build
```

Output in `dist/` for Pages deployment.

## Usage

### Frontend Development

- Pages: `src/pages/*.tsx` – Replace `HomePage.tsx` with your routes.
- Update router in `src/main.tsx`.
- Components in `src/components/` and shadcn/ui.
- Hooks in `src/hooks/`.
- Use `AppLayout` for sidebar layouts.

### Backend API

Add routes in `worker/userRoutes.ts`:

```typescript
import { Hono } from "hono";
import { Env } from './core-utils';

export function userRoutes(app: Hono<{ Bindings: Env }>) {
  app.get('/api/users', (c) => c.json({ users: [] }));
  // Your routes here
}
```

Routes auto-load with hot-reload in dev.

### Environment Variables

Defined in `wrangler.toml` or Cloudflare dashboard:
- `ASSETS`: Static assets fetcher.

## Deployment

Deploy to Cloudflare Workers/Pages:

```bash
bun deploy
```

This builds the frontend and deploys the Worker.

Alternatively:

1. Build: `bun build`
2. Deploy manually: `wrangler deploy`

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/bilbywilby/clarifybill-privacy-first-medical-billing-transparency-tool)

**Custom Domain**: Configure in Cloudflare dashboard under Pages/Workers.

**Preview Deploys**: Use Wrangler previews or Git integration.

## Project Structure

```
├── src/              # React frontend
│   ├── components/   # UI components & shadcn/ui
│   ├── hooks/        # Custom React hooks
│   ├── lib/          # Utilities
│   └── pages/        # Route pages
├── worker/           # Cloudflare Worker backend
│   ├── index.ts      # Core handler (do not edit)
│   └── userRoutes.ts # Your API routes
├── public/           # Static assets
└── ...               # Config files
```

## Scripts

| Script | Description |
|--------|-------------|
| `bun dev` | Start dev server |
| `bun build` | Build for production |
| `bun lint` | Lint codebase |
| `bun preview` | Preview production build |
| `bun deploy` | Build + deploy to Cloudflare |
| `bun cf-typegen` | Generate Worker types |

## Contributing

1. Fork the repo.
2. Create a feature branch (`bun dev`).
3. Commit changes (`git commit -m 'feat: ...'`).
4. Push and open PR.

Follow ESLint/TypeScript rules. No breaking changes without tests.

## License

MIT License. See [LICENSE](LICENSE) for details.

## Support

- [Cloudflare Workers Docs](https://developers.cloudflare.com/workers/)
- [shadcn/ui](https://ui.shadcn.com/)
- Issues: Open a GitHub issue.