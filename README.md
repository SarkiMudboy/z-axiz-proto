# z-axis

AI-powered visual learning platform. Turn STEM diagrams and concepts into
interactive 2D/3D visualizations. See `PRD.md` and `CLAUDE.md` for scope and
architecture.

## Running locally

Prerequisites: Node.js, Docker (for Postgres + MinIO), and the Inngest CLI.

1. **Configure environment.** Copy `.env.example` to `.env.local` and fill it
   in. The defaults match the Docker services below, so for local work you only
   need to add `ANTHROPIC_API_KEY` once the AI pipeline lands.

   ```bash
   cp .env.example .env.local
   ```

2. **Start dependencies** (Postgres + MinIO, which stands in for Cloudflare R2).
   This also creates the `zaxis-uploads` bucket.

   ```bash
   docker compose up -d
   ```

3. **Run database migrations.**

   ```bash
   npm run db:migrate
   ```

4. **Start the Inngest Dev Server** (runs the background generation workflow) in
   its own terminal.

   ```bash
   npx inngest-cli@latest dev
   ```

5. **Start the app.**

   ```bash
   npm run dev
   ```

The upload → generation → viewer lifecycle now runs end-to-end. The AI step is
currently stubbed (`src/server/generation/stub-match.ts`): it keyword-matches
text prompts to one of the hand-authored example visualizations and defaults
image uploads to the engine example. It will be replaced by the provider-backed
AI pipeline.

## Deploying against Cloudflare R2

Local dev uses MinIO; production uses Cloudflare R2 (PRD §20.7). To point the
app at R2:

1. Create a **private** bucket in the Cloudflare dashboard (R2 → Create bucket),
   e.g. `zaxis-uploads`. Do not enable public access.
2. Create an **R2 API token** (R2 → Manage R2 API Tokens) with **Object Read &
   Write**, scoped to that bucket. On creation Cloudflare shows the **Access Key
   ID**, the **Secret Access Key** (only once — copy it), and the **S3
   endpoint** `https://<account-id>.r2.cloudflarestorage.com`.
3. Set the storage env vars accordingly and use `STORAGE_FORCE_PATH_STYLE=false`
   (R2 uses virtual-hosted-style addressing).
4. **Add a CORS policy to the bucket.** The browser uploads directly to the
   signed URL (PRD §20.4), so R2 must allow `PUT` from the app's origin —
   otherwise uploads fail with a CORS error in the browser. In R2 → the bucket →
   Settings → CORS policy:

   ```json
   [
     {
       "AllowedOrigins": ["http://localhost:3000", "https://your-app-origin"],
       "AllowedMethods": ["PUT", "GET"],
       "AllowedHeaders": ["content-type"],
       "MaxAgeSeconds": 3600
     }
   ]
   ```

   Include `http://localhost:3000` in `AllowedOrigins` if you point local dev at
   R2 instead of MinIO — the browser uploads from your dev origin, so it must be
   allowed too. `PUT` covers direct uploads; `GET` is for the viewer loading
   R2-hosted assets (thumbnails, GLTF) cross-origin. MinIO permits this by
   default locally, which is why no CORS setup is needed when using Docker.

## Useful scripts

| Script | Purpose |
|---|---|
| `npm run dev` | Next.js dev server |
| `npm run build` | Production build |
| `npm run test` | Vitest suite |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run lint` | ESLint |
| `npm run db:generate` | Generate a migration from the Drizzle schema |
| `npm run db:migrate` | Apply migrations |
| `npm run db:studio` | Drizzle Studio |
| `npm run schema:generate` | Regenerate the Visualization Spec JSON Schema from Zod |
