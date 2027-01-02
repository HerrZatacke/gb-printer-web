# Game Boy Camera Gallery

## Purpose

Game Boy Camera Gallery is a web application for importing, organizing, editing,
sharing, syncing, and printing images created with the Game Boy Camera.

## Workspace packages

- `packages/gb-printer-web` — statically exported Next.js/React frontend, including
  gallery UI, image editing, import/export, synchronization, printer communication,
  and the local IndexedDB worker.
- `packages/gb-printer-schemas` — shared Zod schemas and TypeScript types for
  images, frames, groups, palettes, plugins, and API contracts.
- `packages/gb-items-source` — transport-independent business logic and repository
  interfaces. It must not depend directly on IndexedDB or SQLite.
- `packages/gb-items-db` — Fastify backend using Drizzle ORM and better-sqlite3.
  Provides the remote REST API, optional Discord OAuth, and WebSocket invalidation.

Use pnpm workspace commands and package names rather than introducing another
package manager or lockfile.

## Architecture and data flow

- The frontend is a static Next.js export; the Fastify service is the separate
  backend, not a set of Next.js server routes.
- Shared domain types belong in `gb-printer-schemas`.
- Shared queries and mutations belong in `gb-items-source` and must continue to
  work through the `ItemsSource` and repository interfaces.
- Local mode: UI → Comlink worker → shared business logic → IndexedDB.
- Remote mode: UI → worker → HTTP API → Fastify → shared business logic → SQLite.
- Remote clients use WebSocket invalidation messages to refresh cached queries
  after mutations.
- Data crossing the HTTP boundary (worker → Fastify) must be JSON-serializable. Use arrays instead of `Set`/`Map`.
- The Docker image serves the built frontend and API together and persists the
  SQLite database through a volume.
- Be aware of the react-hooks/set-state-in-effect ESLint rule when syncing local state with external stores; prefer deriving values over setState inside effects.

## Development

```bash
pnpm install
pnpm dev
```

## Contribution guidelines

- Keep changes focused and preserve unrelated work.
- Preserve the `ItemsSource` contract when changing storage backends.
- Follow the existing React Query, Zustand, component, and hook patterns.
- Prefer file-reading tools and directory listings for exploration. Use shell
  commands for builds, tests, and targeted searches inside the repository; avoid
  broad parent-directory searches or shell-based file reads.
- Do not commit `.env` files, credentials, local database files, or generated
  build output.

## Security and deployment

- Never read, display, or commit `.env` files, session secrets, Discord credentials,
  or other secrets. Ask the user to handle credentials directly.
- Discord OAuth is optional. Without it, the backend has no application-level
  authentication; deployments must provide access control elsewhere.
- The self-hosted setup is currently single-user. Use HTTPS and appropriate
  network protections when exposing it.

## Dependency updates
- Keep dependency versions centralized in the root pnpm catalog in pnpm-workspace.yaml; package manifests should continue using catalog:.
- Transitive dependency updates need extra care: pnpm update may leave them unchanged. Inspect pnpm why <package> and parent semver ranges before choosing a lockfile update or targeted override. Review audit-related minimumReleaseAgeExclude changes as well.

## Version updates
- For packages intended for release (`gb-items-db` and `gb-printer-web`), use
  the appropriate semver increment. Routine fixes should use patch bumps;
  reserve minor and major bumps for intentional compatibility changes.
- `gb-items-source` and `gb-printer-schemas` are private workspace packages
  loaded through pnpm's monorepo links and normally do not need version bumps
  for internal changes.
- Leave the private root monorepo manifest unchanged.
- Suggest a commit message in the form of `gb-items-db version x.x.x
gb-printer-web version x.x.x`

## References

- [Root README](README.md)
- [Frontend README](packages/gb-printer-web/README.md)
- [Shared business logic README](packages/gb-items-source/README.md)
- [Backend README](packages/gb-items-db/README.md)
