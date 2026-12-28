# Long call QMF dashboard

The dashboard supports two audit workflows:

- **Start an audit** opens the QMF scorecard in the app. It contains all 41 scoring parameters from the supplied workbook, captures counsellor, mapped team lead, audit/call dates, reference and scenario, calculates the weighted score, and applies the QMF zero-tolerance rule.
- **Upload QMF files** remains available for completed Excel workbooks.

Both workflows save to the shared Supabase database and feed the same dashboard, filters, date grid and audit register. Counsellor-to-team-lead assignments are stored in the private-to-authenticated-users `qmf_directory` table; the roster is not shown in the dashboard UI.

## Download audits

The **Raw audit data** panel exports all synced audits as CSV or Excel, regardless of the dashboard filters. Each audit occupies one row. The export includes counsellor and team information, audit details, score totals, all 41 parameter responses, weights, types and scores, the seven ZTP checks, and notes. Excel includes a **Parameter Guide** sheet with the full prompts. Older records may have blank fields if those details were never stored.

The audit register offers a PDF and CSV download for each completed audit. **Export filtered CSV** downloads all audits matching the current filters and search, with one QMF scorecard block per audit. Both formats follow the supplied workbook's metadata, score summary, six-column parameter table, ZTP checks and notes. The PDF includes table borders, colour and page headings. CSV preserves the cell values and row order, but cannot store visual styling. New in-app audits and new workbook uploads retain their detailed QMF responses. Older uploads may contain only the summary fields that were originally saved, so their exports can lack detailed responses.

Missing required answers are highlighted when saving. The form keeps the selections already made, including when the database rejects a save. A new audit starts only after the current form is closed or saved.

## Downloadable quick reference

The dashboard includes a table with counsellor, team lead, YTD audit count and average score, MTD audit count and average score, and the previous month's count and average. **Download Excel** exports the displayed rows to an `.xlsx` file. The month filter sets the reporting month. With **All months** selected, the current month is used. For the current month, YTD and MTD include audits through today. For a past month, they include audits through its last day. The previous month is always a full calendar month. Team lead and counsellor filters also apply to the table and export. Averages are blank in Excel when there are no audits.

## Update an existing Supabase project

1. In Supabase **SQL Editor**, run the updated `supabase-setup.sql`. It adds the auditor field and other audit columns, creates/seeds the counsellor directory, and preserves existing directory assignments.
2. In the GitHub Pages repository, replace/add `index.html`, `app.js`, `reports.js`, `raw-exports.js`, `qmf-template.json`, and `supabase-setup.sql` at the published site root.
3. Commit the changes and hard-refresh the site after the Pages deployment completes.

The QMF checklist is embedded in `app.js`. `qmf-template.json` is also included as a reference copy of its prompts, section names, weights and parameter types.

## QMF scoring

- Scoring parameter: Yes or NA earns its positive weight; No earns zero.
- Fatal parameter: Yes or NA adds the absolute weight; No subtracts the absolute weight.
- Maximum possible points are the sum of absolute QMF weights. Final percentage is points divided by that maximum.
- A ZTP breach overrides the final score to 0. Any non-scoring ZTP check marked No automatically sets the breach selection to Yes. When all such checks are corrected, the selection returns to the auditor's previous choice. Workbook uploads apply the same rule.

The directory assignment is used for all existing and new audits. For a counsellor not in the directory, uploaded QMFs fall back to the workbook auditor field; in-app audits require a directory match for the assigned team lead.

## Hosting and access

The app is static and can stay on GitHub Pages. Team leaders use the same site and Supabase project, sign in with their Supabase accounts, and save audits to the shared database. The current SQL allows authenticated accounts to read the shared audit register and directory and add audits. Keep Supabase secret/service-role keys out of the website; use the publishable (or legacy anon) key in the browser.
