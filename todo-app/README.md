# Todo app

A small todo app built with Next.js (App Router, TypeScript). Todos live in projects, can have a due date and a priority, and can be searched, sorted, reordered, exported and imported. The app is installable and works offline. Everything is stored in the browser's `localStorage`, so there is no database, server secret or environment variable.

## Features

- **Projects.** Create, rename, delete and switch between projects. The default `Inbox` project cannot be deleted (it can be renamed). Every todo belongs to one project, and a todo can be moved to another project with the project menu on its row. Deleting a project moves its todos to Inbox, so no todo is lost. "All projects" shows every todo.
- **Due dates and priority.** Each todo has an optional due date and a priority (low, medium, high). Overdue and due-today todos say so in text ("Overdue: Mar 3, 2026", "Due today") with a symbol and a different border, not only a color. Finished todos are never shown as overdue. Sort by manual order, due date (undated last) or priority (high first).
- **Search and filters.** The search box filters as you type (after a 250 ms pause) and combines with the All / Active / Done filter and the project filter.
- **Reorder.** Every todo has "Move up" and "Move down" buttons. They are available in "Manual order" and swap a todo with its visible neighbour, so they also work while a filter or a search is active.
- **Import / export.** "Export JSON" downloads all data. "Import from JSON file" checks the file against a schema and shows what is wrong if it is not valid. A valid file is never applied directly: a confirm step shows how much data will be replaced, and "Cancel import" leaves everything as it was.
- **Offline and installable.** A web app manifest and a small service worker (`public/sw.js`) cache the app shell, so the app opens without a network and can be installed from the browser. No external service is used.
- **Accessibility.** See below.
- **Dark / light.** The toggle in the header remembers the choice. Without a saved choice the system preference is used.

## Run it locally

Requires Node.js 20.9 or newer.

```bash
cd todo-app
npm install
npm run dev      # http://localhost:3000
```

Other scripts:

```bash
npm test         # unit and component tests (Vitest, Testing Library, jsdom)
npm run lint     # ESLint
npm run build    # production build
npm start        # serve the production build
```

The service worker is only registered in a production build (`npm run build && npm start`), so it does not get in the way of hot reload. To try offline mode, open the production build once, then switch the browser to offline (DevTools > Network) and reload.

## Data format and migration

Everything is stored as JSON under the `localStorage` key `todo-app:todos`. The theme choice is stored separately under `todo-app:theme` (`"light"` or `"dark"`). The export file has exactly the same format as the stored data.

### Version 2 (current)

```json
{
  "version": 2,
  "projects": [
    { "id": "inbox", "name": "Inbox" },
    { "id": "3f2a...", "name": "Work" }
  ],
  "todos": [
    {
      "id": "b7c1...",
      "text": "Write report",
      "done": false,
      "createdAt": 1767225600000,
      "projectId": "3f2a...",
      "dueDate": "2026-03-31",
      "priority": "high"
    }
  ]
}
```

- `todos` is in manual order; the order is what the Move up / Move down buttons change.
- `dueDate` is `YYYY-MM-DD` in local time, or `null`. `priority` is `"low"`, `"medium"` or `"high"`.
- The schema (`src/lib/data.ts`, written with [zod](https://zod.dev)) also requires that ids are unique, that the `inbox` project exists and that every `projectId` refers to a project in the file.

### Version 1 (the first release)

Version 1 had no version number: the stored value was a plain array of `{ id, text, done, createdAt }`.

### Migration

On load, a stored array is recognised as v1 and migrated in memory: every valid todo is kept in its order and put in the `Inbox` project with no due date and `medium` priority. Entries that are not todos are dropped, and a repeated id gets a suffix so ids stay unique. The stored value is left as it is until the first change, which then writes version 2. Importing a v1 file works the same way. A file with a `version` newer than 2 is rejected with an explanation. Stored data that is unreadable is treated as empty, as in version 1.

## Deploy to Vercel

1. Push this repository to GitHub, GitLab or Bitbucket.
2. In Vercel, choose **Add New... > Project** and import the repository.
3. Set **Root Directory** to `todo-app`. Vercel detects Next.js and fills in the build settings.
4. Click **Deploy**. No environment variables, database or other configuration are needed.

With the Vercel CLI, run `vercel` from inside `todo-app/` instead.

Service workers need HTTPS (or `localhost`), which Vercel provides. `next.config.ts` sends `Cache-Control: no-cache` for `/sw.js` so that browsers pick up a new version of the service worker after a deploy.

## Project layout

- `src/lib/todos.ts`: the original todo logic (add, toggle, edit, delete, filter, parse). Its functions accept any todo-shaped type, so they also work on v2 todos.
- `src/lib/model.ts`: v2 types and the pure logic for projects, due dates and priority.
- `src/lib/view.ts`: project / status / search filtering, sorting and reordering.
- `src/lib/dates.ts`: due-date checks and labels.
- `src/lib/data.ts`: the schema, v1 migration, loading, export and import validation.
- `src/lib/theme.ts`, `src/lib/store.ts`: `localStorage` access, exposed to React through `useSyncExternalStore`.
- `src/app/TodoApp.tsx`: the main UI, with `ProjectBar.tsx`, `TodoItem.tsx`, `DataTools.tsx`, `ThemeToggle.tsx` and `ServiceWorker.tsx`. Styles are in `TodoApp.module.css` and `globals.css`.
- `src/app/manifest.ts` and `public/`: the web app manifest, icons and `sw.js`.
- Tests sit next to the code: `*.test.ts` for the logic, `TodoApp.test.tsx` for the main flows.

## Accessibility

- Every input has a label, and everything works from the keyboard (Enter saves an edit, Escape cancels it).
- Focus is clearly outlined. After adding a todo focus returns to the input; after deleting one it moves to the next todo (or the input when the list is empty); after a move it stays on the button; after deleting a project it moves to Inbox; after an edit it returns to the Edit button; the import confirm step starts on its safe "Cancel import" button.
- Filter, project and dark mode buttons expose their state with `aria-pressed`.
- A live region announces changes (added, deleted, moved, imported, ...), and search results are announced with their count. Form errors use `role="alert"`.
- Overdue and due-today states are written out and marked with a symbol and border style, not only color.
- Animations and transitions are reduced when the system asks for reduced motion.

## Not covered by automated tests

The tests run in jsdom. Installing the app, the service worker and offline reloads, the file download and the file picker, and the visual layout need a real browser and were not checked by the tests.
