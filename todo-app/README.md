# Todo app

A small todo app built with Next.js (App Router, TypeScript). Add, complete, edit and delete todos, and filter them by All / Active / Done. Todos are stored in the browser's `localStorage`, so there is no database, server secret or environment variable.

## Run it locally

Requires Node.js 20.9 or newer.

```bash
cd todo-app
npm install
npm run dev      # http://localhost:3000
```

Other scripts:

```bash
npm test         # unit tests for the todo logic (Vitest)
npm run lint     # ESLint
npm run build    # production build
npm start        # serve the production build
```

## Deploy to Vercel

1. Push this repository to GitHub, GitLab or Bitbucket.
2. In Vercel, choose **Add New... > Project** and import the repository.
3. Set **Root Directory** to `todo-app`. Vercel detects Next.js and fills in the build settings.
4. Click **Deploy**. No environment variables are needed.

With the Vercel CLI, run `vercel` from inside `todo-app/` instead.

## Project layout

- `src/lib/todos.ts`: pure todo logic (add, toggle, edit, delete, filter, parse), covered by `src/lib/todos.test.ts`.
- `src/lib/store.ts`: `localStorage` access, exposed to React through `useSyncExternalStore`.
- `src/app/TodoApp.tsx`: the UI. Styles are in `TodoApp.module.css` and `globals.css`.

## Accessibility

Inputs have labels, everything works from the keyboard (Enter saves an edit, Escape cancels it), focus is clearly outlined, and filter buttons expose their state with `aria-pressed`.
