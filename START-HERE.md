# CampusDB on Windows

## Run the updated copy

1. Extract the ZIP to a new folder. Open the extracted **CampusDB** folder in VS Code. You should see `package.json` and `src` together.
2. Open **Terminal > New Terminal**. In PowerShell, run the following from the new folder. The first command copies your existing local Supabase settings.

```powershell
Copy-Item -LiteralPath "$HOME\Documents\CampusDB\.env.local" -Destination .\.env.local
npm.cmd ci
npm.cmd run dev
```

3. Open [localhost:3000](http://localhost:3000). Use the URL shown in the terminal if port 3000 is busy. Press Ctrl+C to stop the server.

This project uses Node.js 24 and npm. If your clone has moved, copy `.env.local` from the current clone into the folder beside `package.json` instead. Keep it out of Git. The app uses the project URL and publishable key in that file. Your existing CampusDB account works against the same project. Any post you publish locally goes to the connected database. Use a test project or save as a draft for testing.

## Enable branch and interest tags

If your database already supports post banners from main, only the tag migration is needed. If banner storage has not yet been set up, apply `20261226000001_posting_banners.sql` first. Run the banner script only once because it creates storage policies. If you previously ran the tag SQL manually, the tag columns are already present. The same tag script has been renumbered to avoid a version collision.

1. Open `supabase/migrations/20261226000002_posting_tags.sql` in VS Code and copy the complete file.
2. Open your intended project in Supabase. Go to **SQL Editor > New query**. Paste the SQL, review it and click **Run** once.
3. Reload the dashboard. Allow about a minute for the public Posts cache to refresh. If the controls are still missing, restart the development server.

This adds two lists to each post. Existing rows start with empty lists. The page can still display posts without those columns, but branch and interest controls stay hidden until they are available. For an empty database see the full migration list in README.md.

## Try it

- `/` opens Posts. `/home` has the original introduction, also linked from the footer as About CampusDB.
- Open the dashboard as a club head. Select a type explicitly and choose any relevant branches and interests. All Branches matches every branch. Leaving this field blank makes no claim about the audience.
- Older Project Opening entries appear as Recruitment. The update does not guess the intended type of posts already saved as Recruitment.
- Apply a few filters and move to the next page. The address keeps the selections so you can share the filtered link.
- Use the bottom-right button to switch themes. Light is the first-visit default. The choice stays in this browser until you change it or clear site data.

## How it works

- Next.js connects URLs to files. `next.config.ts` sends visitors to `/portal`. The page in `src/app/portal/page.tsx` renders Current Listings.
- React components are reusable parts of the page. `PostingTags.tsx` renders badges, `TagPicker.tsx` handles multiple selections and `ThemeToggle.tsx` saves the theme in browser storage.
- `src/lib/posting-tags.ts` defines the choices. Its `filterListings` function combines the filters, then sorts the results before the page shows 12 at a time.
- `src/app/actions/postings.ts` checks the submitted values on the server before saving them in Supabase.

## Keep your Git history

This ZIP is a source snapshot. Keep your original clone for Git. After testing, save your current work on a branch in that clone. Compare the updated `src` and `tests` folders, `next.config.ts`, `package.json` and documentation with your clone. Bring over the changes and the new SQL file on your branch, then review the diff before committing. Keep your existing `.git` and `.env.local` private.
