# CampusDB maintenance

The web application uses Supabase for organization profiles, authentication and portal postings. This directory contains the separate research, validation and publication workflow. Its inputs include unpublished research and should remain internal.

## Local checks

Run these from the project root. Neither command writes to the database.

- `npm run validate:import` checks the research inventory in `maintenance/data/`.
- `npm run import:dry-run` validates the historical set of 86 staging candidates. It does not approve or publish them.

To regenerate the local review reports, run these commands in order.

```sh
node maintenance/scripts/generate-review-queue.js
node maintenance/scripts/classify-publications.js
```

They write to `maintenance/reports/`. The queue generator replaces the prior three versions. The classifier processes the historical queue after four previously approved records are set aside. Review the hard-coded counts and approval lists before changing the inventory. These reports describe a past dataset, not a live count.

## Database operations

Only use a separate local database and a reviewed backup for import and publication work. These scripts retain the original project’s dataset-specific assumptions. They are outside the normal web app workflow.

| Script | Responsibility |
| --- | --- |
| `import-staging.js` | Stages research rows. Defaults to a dry run and requires a local `DATABASE_URL`. |
| `publish-approved.js` | Applies a specific historical approval list. Requires a local `DATABASE_URL` and explicit confirmation. |
| `publish-bulk.js` | Checks a separate bulk list using Supabase. Defaults to dry run. Reads environment variables from the shell or Node’s `--env-file` option. |

The public anonymous client should not have write permissions. Do not relax the database policies to make a publication script succeed. The placeholder `npm run import:apply` deliberately does not write. Review the original approval records and the current database state before considering a write.

The original SQL tests are in `supabase/tests/database/`. They contain assumptions about historical data counts. Review those assumptions for your database state before interpreting results. The old browser-side helper that attempted writes against named profiles and could report success on allowed writes is excluded.

## File map for existing maintainers

- The original developer-kit data directory is now `maintenance/data/`. Only inputs read by the retained scripts are included.
- The old `generate-review-queue-final.js` is now `generate-review-queue.js`.
- Review outputs formerly mixed into `docs/` are generated as `profile-review.csv`, `bulk-review.csv` and `publication-summary.md` in `maintenance/reports/`.
- Historical approval CSVs, one-off connection checks, older variants and original research documents remain in the original ZIP. Keep that archive private.
