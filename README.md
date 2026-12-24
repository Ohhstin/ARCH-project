# END Design Lab and studio Muttam

One Next.js site for two studios, with a CMS at `/admin`.

- `/` asks visitors to choose a studio. `/end` and `/muttam` show the same pages
  with each studio's own content; `proxy.ts` tells the server which one is open.
- In the code and the database studio Muttam is called `muttom`.
- `components/ProjectGrid.tsx` and `ProjectCard.tsx` are the home page archive,
  where projects open in place.
- `lib/cms-data.ts` reads and saves all content.

## Run it

```bash
npm install
npm run dev
```

Open http://localhost:3000. Without any settings, content is saved to
`data/*.json` and uploaded photos to `public/uploads`.

## Hosting

The site runs on Vercel. Content is stored in Cloudflare D1 and photos in Vercel
Blob. `.env.example` lists the settings each of them needs.
