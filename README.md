# Case Database

Case Database is a searchable collection of pathology cases that you can quickly filter, sort, and organize in different ways, with easy CSV exports. It is a single file that opens in your web browser but is not online so real accession numbers can be used for easy copy/paste into EMR or digital image viewing software. There is nothing to install and no account.

**Light mode**

![The Case Database table in light mode, showing made-up sample cases](docs/table-light.png)

**Dark mode**

![The Case Database table in dark mode, showing made-up sample cases](docs/table-dark.png)

*All cases shown are made up.*

## Getting started

1. Download `case-database.html` from the [latest release](https://github.com/agersten/case-database/releases/latest).
2. Put it in a folder where it can stay. Moving or renaming it later can make your saved cases seem to disappear.
3. Double-click it to open it in Chrome or Edge.
4. Click **Add case**, import a CSV file or backup, or load the 30 made-up sample cases to look around first. You can remove them in one click.

For step-by-step instructions with pictures, see the [instruction manual (PDF)](guide/case-database-manual.pdf).

## What you can do

- **Record** the case number, diagnosis, organ system, organ, specimen type, stains and IHC, molecular findings, recut location and comments.
- **Browse** cases in a sortable and filterable table or grouped by diagnosis and organ system.
- **Find** cases by searching everything at once, or by combining filters.
- **Step through** cases in large, readable text with the arrow keys.
- **Edit or delete** several cases together, with Undo.
- **Import and export** backups and CSV spreadsheets.
- **Export** filtered and sorted lists as CSV spreadsheets with one click.
- **Share** a view-only copy that others can search and export as CSV but not edit, with or without case numbers and comments.
- **Switch** between light and dark mode.

## How many cases it can hold

The app works best with up to a few thousand cases. Adding more than that may make it sluggish when opening, searching or saving.

## Keeping your cases safe

**Your cases are stored in your browser, not in the app file.** They exist only in that browser on that computer, and clearing its browsing data erases them.

- **Save backups regularly.** Click the floppy disk button at the top, or open **Backup and sharing**.
- **To restore a backup or move to another computer,** save a backup, and then import the backup file with the import button at the top (an arrow going into a file) or on the **Backup and sharing** menu. Importing adds to the cases already there and doesn't remove any.

## Privacy

- The app doesn't send your cases anywhere. It is built to block contact with any server.
- Nothing is encrypted. Anyone who can use your browser profile, or open a backup, can read your cases.
- Case numbers can count as patient identifiers. Keep backups, CSV files and view-only copies in an approved location. Leaving case numbers and comments out of a view-only copy does not remove identifying details typed into other boxes.
- **Never add real case data to this Github repository,** including in screenshots, tests or issues.

## Updating to a new version

1. Note your case count and save a backup.
2. Close every tab that has the app open.
3. Replace the old `case-database.html` with the new one, in the same folder and with the same name.
4. Open it in the same browser and check the count.
5. If the count is wrong, import your backup before adding anything.

Your version number is at the bottom of **Backup and sharing**.

## For developers

The app is plain HTML, CSS and JavaScript in `case-database.html`, with no dependencies or build step. Read [CLAUDE.md](CLAUDE.md) before changing anything. It covers the design, the reasons behind it, known problems and the names that must never change.

The checks need Node.js, Playwright and Chromium, and use only made-up cases:

```bash
node tests/run.js                  # everything
node tests/run.js add-case import  # only checks whose names contain these words
```

They run in Chromium only. Safari and Firefox have not been tested.

Raise `VERSION` in `case-database.html` with every change to the app. When the change reaches `main`, GitHub makes a release with that number automatically.

---

Created by Adam Gersten
