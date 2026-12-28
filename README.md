# Long call QMF dashboard

The dashboard supports two audit workflows:

- **Start an audit** opens the QMF scorecard in the app. It contains all 41 scoring parameters from the supplied workbook, captures counsellor, mapped team lead, audit/call dates, reference and scenario, calculates the weighted score, and applies the QMF zero-tolerance rule.
- **Upload QMF files** remains available for completed Excel workbooks.

Both workflows save to the shared Supabase database and feed the same dashboard, filters, date grid and audit register. Counsellor-to-team-lead assignments are stored in the private-to-authenticated-users `qmf_directory` table; the roster is not shown in the dashboard UI.

## Downloadable quick reference

The dashboard includes a table with counsellor, team lead, YTD audit count and average score, MTD audit count and average score, and the previous month's count and average. **Download Excel** exports the displayed rows to an `.xlsx` file. The month filter sets the reporting month. With **All months** selected, the current month is used. For the current month, YTD and MTD include audits through today. For a past month, they include audits through its last day. The previous month is always a full calendar month. Team lead and counsellor filters also apply to the table and export. Averages are blank in Excel when there are no audits.

## Update an existing Supabase project

1. In Supabase **SQL Editor**, run the updated `supabase-setup.sql`. It safely adds the in-app answer, call-date and ZTP columns, creates/seeds the counsellor directory, and refreshes the active counsellor-to-L1 assignments.
2. In the GitHub Pages repository, replace/add all four files from this folder at the published site root: `index.html`, `app.js`, `qmf-template.json`, and `supabase-setup.sql`.
3. Commit the changes and hard-refresh the site after the Pages deployment completes.

`qmf-template.json` must remain beside `index.html` and `app.js`. It contains the prompts, section names, weights and parameter types extracted from the QMF form.

## QMF scoring

- Scoring parameter: Yes or NA earns its positive weight; No earns zero.
- Fatal parameter: Yes or NA adds the absolute weight; No subtracts the absolute weight.
- Maximum possible points are the sum of absolute QMF weights. Final percentage is points divided by that maximum.
- A ZTP breach overrides the final score to 0.

The directory assignment is used for all existing and new audits. For a counsellor not in the directory, uploaded QMFs fall back to the workbook auditor field; in-app audits require a directory match for the assigned team lead.

## Hosting and access

The app is static and can stay on GitHub Pages. Team leaders use the same site and Supabase project, sign in with their Supabase accounts, and save audits to the shared database. The current SQL allows authenticated accounts to read the shared audit register and directory and add audits. Keep Supabase secret/service-role keys out of the website; use the publishable (or legacy anon) key in the browser.
