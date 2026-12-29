# Case Database

Notes for a Claude session that has not seen the earlier conversation. Read this before changing anything.

## What it is and who it's for

A personal, searchable collection of good example cases, organized by diagnosis. The owner is a pathologist and not a programmer. They add and edit cases; colleagues or trainees may be given a view-only copy to browse.

The whole app is one file, `case-database.html`. It is opened by double-clicking it in Chrome or Edge. There is no server, account, install or build step, and it works offline.

It was called "Case Index" (`case-index.html`) until the rename. Some internal names still say so on purpose (see "Never change these").

## Privacy: read first

- Real case numbers can count as patient identifiers. Never put real case data in this repo, in tests, in screenshots or in examples. Use made-up cases only.
- The app file itself contains no case data. **Backups (`.json`), CSV exports and view-only copies (`.html`) do.** Never commit them, even though the repo is private. `.gitignore` blocks their usual file names, but a renamed file would get past it.
- The app must not contact any server. A Content-Security-Policy in the page enforces this. Do not add web fonts, CDNs, analytics or remote images.
- The app does not encrypt anything. Cases are readable by anyone who can use that browser profile or open a backup.

## What it does

- **Table:** sortable columns; column titles, case count, filter bar, and the search and filters stay in place while scrolling. Clicking a row opens the case. A small button copies the case number.
- **Columns:** a button at the far right above the list, in the table view only, opens tick boxes to hide any column except case number and diagnosis. While any are hidden it turns red and bold and says "Columns (2 hidden)". Hiding affects only the table; search, filters, the case screen and CSVs still use everything. Hiding the sorted column goes back to newest first.
- **By diagnosis:** organ system headings, then diagnosis, then organ, then case numbers. Clicking the tab always starts with every heading collapsed, even with a search or filter on. Changing the search or filters while there opens the matching headings.
- **Search and filters:** search covers everything. Each filter takes several ticks, meaning "any of these". Shift+click ticks or unticks everything from the last choice clicked to this one, skipping any hidden by Find; it starts fresh each time a menu opens. Stains and Molecular also have an OR / AND switch (AND means only cases with all of them), which appears once two or more are ticked; the chips then say (OR) or (AND). Every filter starts with "Blank" (nothing entered) and "Not blank" (anything entered), above a thin line. "Not blank" is always ticked alone; "Blank" can be combined with other choices, except in AND. An obvious blue bar with removable chips shows when something is filtered; the case count and buttons stay in their own row under it.
- **Search and filters stay in view** while scrolling, in both views. Changing one while scrolled down goes to the first match, without moving an open menu. When the window is too narrow for them to fit on one line (about 1230 pixels) or under 500 pixels tall, they scroll away and only the rows under them stay.
- **Back to top:** a floating button at the bottom right, in both views and in view-only copies. It appears after scrolling down 400 pixels. The page has extra room at the bottom so it never covers the last case.
- **Case screen:** large text, with previous/next arrows (and arrow keys) that follow the current filter and sort order.
- **Add case:** a pop-up box. It stays open after a save so several cases can be added in a row. "Keep organ system and specimen type for the next case" starts unticked.
- **Checkboxes:** always at the left of the table, with one in the titles that ticks everything shown. Shift+click ticks a range. Edit and Delete buttons appear beside the case count only while something is ticked (with Undo afterward), and their room is always reserved so ticking never moves anything. With just one ticked, Edit opens the same edit window as an opened case, and saving or canceling returns to the list with it still ticked. Clicking the rest of a row opens the case. Any change to the search or filters unticks everything.
- **Empty screen:** "No cases yet" has Add case, Import and Load sample cases, all solid blue. Import opens the same file chooser as Backup and sharing, but goes straight to the cases afterward.
- **Backup and sharing:** save a backup, make a view-only copy (optionally without case numbers or comments), import a backup or CSV, export a CSV, load or remove 30 made-up sample cases. The floppy disk button in the header also saves a backup, and the arrow-into-a-file button beside it imports, going straight to the cases afterward. The "Save these as CSV" button above the list exports everything the search and filters show; ticks make no difference to it.
- **View-only copies** can export CSVs too: the same button is always there, saying "Save all as CSV" when nothing is filtered. Left-out case numbers appear as "Example 1" and so on, left-out comments are blank, and the date added is not included because these copies never show it.
- The bottom of Backup and sharing shows "Case Database Version ..." and "Created by Adam Gersten". View-only copies don't have that box, so they don't show it.
- Light and dark mode (a moon or sun button in the header, showing what a click switches to), colored organ system labels, and a blue microscope beside the title and on the browser tab.

## How it's built

Plain HTML, CSS and JavaScript in one file, with no framework or dependencies. The script is divided by `/* ---------- section ---------- */` comments: storage, search/filter/sort, views, ticked cases, case form, dialogs, files, light and dark, start.

- **`FIELDS`** (near the top of the script) defines every category. The form, table, filters, CSV and batch edit are all built from it. To add a category, add one line; existing cases just show it as blank. Its comment explains the options.
- `h(tag, props, ...children)` builds page elements. It inserts text safely; keep using it rather than `innerHTML` for anything a person typed.
- `commit(change, counts)` is the **only** way to change saved data. It picks up other tabs' changes, applies the change, raises the revision number, saves and redraws.
- `render()` redraws the current page from `state`.
- One `<dialog id="dlg">` is reused for every pop-up. `openDlg(...)` fills it, and its `className` (`case`, `backup`, `add`, `edit`) decides whether clicking outside closes it.
- `ORGAN_COLORS` holds 13 light/dark color pairs. Organ systems typed in by hand reuse one of them, always the same one for the same name.
- View-only copies: `SHELL` captures the page's own source before anything else runs, and cases are placed in the `#embedded` element. When that element isn't `null`, the page runs in `viewer` mode with editing removed.
- `html[data-ready]` is set when start-up finishes; automated checks should wait for it.

## How it stores data

Cases live in the browser on the owner's computer, not in the HTML file. Clearing browsing data erases them, so backups matter.

Each save goes to two places:

1. `localStorage`, key `caseIndex.v1`
2. IndexedDB, database `caseIndex`, store `kv`, key `state`

The saved object is `{cases, unsaved, lastBackup, rev}`. On start-up the copy with the higher `rev` wins. If one copy is damaged the other is used; if there is no good copy, the app shows a warning and turns saving off so nothing is overwritten. The dark mode setting (`caseIndex.theme`) is kept in both places too. Versions up to 0.37 also saved `caseIndex.collapsed`; it is no longer used.

A case is `{id, added, updated, caseNumber, diagnosis, organSystem, site, specimen, stains[], molecular[], recut, comments}`, plus `sample: true` for made-up ones. Text dates are ISO format. `recut` (Recut location, where the recut slides are kept) was added after 0.38; cases saved before then don't have it and show it as blank.

Backups are JSON: `{app: 'case-index', version: 1, made, cases}`. Importing adds to what is there: a case with the same `id` is updated only if the imported one is newer, and one with the same case number and diagnosis is skipped.

### Never change these

Changing any of them can make the owner's existing cases or old backups stop loading:

- the `caseIndex...` storage names
- the `'case-index'` mark inside backup files
- any `key` in `FIELDS`. The Organ category's key is `site` because it was once called Site; only the label changed.
- the file name `case-database.html`, without a plan. Some browsers tie saved data to the file's name and folder.

## Decisions and why

| Decision | Why |
|---|---|
| Local file, not a website | Case numbers may be patient identifiers, so data stays on the owner's computer |
| Two stores with a revision number | A newly opened page was sometimes given an old or empty copy of `localStorage`; saving over it could have lost cases |
| Same case number allowed more than once, with a notice | One accession can hold more than one good example |
| Organ systems, specimen types and diagnoses are suggestions, not fixed lists | New ones can simply be typed; existing spelling is reused so groups don't split |
| Commas and semicolons inside parentheses don't separate entries | `t(14;18)` was being split in two |
| Clicking outside closes the case, Backup and sharing, Add case and edit windows, but not the delete question | The owner asked for each of these. Add case and the edit windows ask first if anything is typed, so a stray click can't lose it |
| Import adds rather than replaces | Importing can't wipe out existing cases |
| CSV cells starting with `=`, `+`, `-` or `@` get a leading apostrophe | Stops spreadsheets from running them as formulas; removed again on import |
| Dark mode backgrounds are near-black neutral gray (`--bg` `#0c0c0c`, `--surface` `#191919`) | The owner chose this over the earlier purple tint, a lighter charcoal, true black, blue slate and soft gray |
| Hidden columns are never saved; every column is back when the app is reopened or refreshed | The owner asked for this, so nobody thinks information is missing |
| By diagnosis starts fully collapsed each time its tab is clicked; open headings are not remembered | The owner asked for this. Remembering them left some open unexpectedly, such as newly added organ systems |
| Checkboxes are always shown; there is no separate "Select cases" mode | The owner disliked the list shifting sideways to make room for them |
| Changing the search or filters unticks everything | No number of ticked cases is shown, so cases out of sight must never be ticked when Edit or Delete is clicked |
| Search and filters stay in view, and there is also a floating "Back to top" button | The owner chose the first so filters can be changed from anywhere, then asked for the button too after using 0.42 |
| "Blank" and "Not blank" in the filters, not "None selected" | The owner wanted a way to find cases with anything entered. This wording is familiar from Excel, and "None selected" could be read as nothing ticked in the filter |
| Sample organs are plain ("Lung", not "Left upper lobe") | The owner uses this category for the organ, without laterality |

## Tried, and not kept

- **Save / Save as to one backup file** (File System Access API). It was built and worked in Chromium, with warnings before replacing a fuller backup, but the owner shelved it: permission prompts and extra choices could confuse other users. Each backup is still a separate download. Don't bring it back unless asked.
- **`localStorage` alone.** Not reliable enough when opening the file directly; see above.
- **Selectable case number text.** Replaced by the copy button, so clicking the number opens the case.
- **Removed on request:** the date added column, hint text inside the form boxes, and Add case as a full page.
- **Designs turned down:** colored table blocks or whole tinted rows (chose small labels), a solid blue Add case button (chose the outline), and other microscope drawings.
- **A gray label for new organ systems.** The owner preferred reusing the existing colors.
- **CSS-only frozen column titles.** They don't work when the table also scrolls sideways, so narrow windows use a small script (`freezeTitles`).

## How the owner likes to work

- Use plain, non-technical language, and keep explanations short.
- **The owner is new to coding and GitHub.** Say what happened and what it means for them, not how it was done. Avoid terms such as branch, commit, merge and pull request, or explain them in a few everyday words. Give any steps they need to take one at a time, and recommend a choice rather than listing technical options.
- **Show a preview image before changing the app** when a change affects how it looks, in light and dark mode where it matters. Offer two or three options when they ask for mockups, with a recommendation. Update the real file once they approve. Small changes with exact instructions can go straight in.
- When they say "talk this through with me first", don't build anything yet.
- Keep the interface simple and uncluttered. Other people may use it.
- The main color is the blue already in use (`--accent`: `#2f73d0` light, `#6ba6f5` dark).
- Say honestly what was and wasn't tested.
- With each new version, include the steps for switching safely: check the case count and save a backup; close all tabs with the app; replace the file in the same folder under the same name; open it in the same browser and check the count; if it's wrong, import the backup before adding anything.

## Testing

The checks are in `tests/`. They use Playwright with Chromium, open the app file directly and contain only made-up cases.

```bash
node tests/run.js                  # everything, about 30 seconds
node tests/run.js add-case import  # only checks whose names contain these words
```

Playwright and Chromium must be installed; Claude Code cloud sessions already have them.

- `SHOTS=1 node tests/run.js` also saves preview images in `tests/.out/`, which git ignores.
- `APP=path/to/file.html` checks a different copy of the app.
- Before replacing the app, check that cases saved by the last version survive: `git show HEAD:case-database.html > /tmp/previous.html`, then `PREV=/tmp/previous.html node tests/run.js new-version`. Without `PREV`, an older version in `tests/fixtures/` is used. (`renamed-file` also uses `PREV`.)
- `tests/fixtures/` holds two old versions of the app, kept to prove that their cases and backups still load, and a made-up backup file.

When a request changes how the app behaves, update the matching check and add new ones for new features.

Not tested: Safari, Firefox, Chrome or Edge themselves, a real Windows or Mac computer, or opening the CSVs in Excel.

## The guide for colleagues

`guide/about-case-database.html` is a scroll-down product page with pictures of the app, for showing it to other pathologists. The owner chose this over a working demo so nobody mistakes it for the app. It is one self-contained file that can be emailed or hosted as a Claude artifact. It has the app's moon and sun button; each picture is in the file twice, light and dark, and the page shows the matching one. The reader's choice is saved as `caseGuide.theme`, separate from the app's.

Don't edit it directly. Change the words or layout in `guide/page.html`, then run `node guide/build.js`, which takes fresh pictures of the app using the made-up sample cases. Do this after any version that looks noticeably different, then republish the hosted copy. It is not part of the app, so changing it doesn't need a new `VERSION`.

## The instruction manual

`guide/case-database-manual.pdf` explains every feature in plain language, for people who know Excel but have never used a database app. Don't edit the PDF. Change the words in `guide/manual.html`, then run `node guide/build-manual.js`, which takes fresh pictures using made-up cases, fills in the version number, contents list and page numbers, and stops if anything doesn't fit on its page. Each `<section class="page">` is one printed page. Look at every page afterward.

Update it whenever a feature changes, so its steps and button names stay right. It is not part of the app, so changing it doesn't need a new `VERSION`.

## Version numbers

**Raise `VERSION` (near the top of the script in `case-database.html`) with every change to the app**, normally by 0.01 (0.31, 0.32, ...), or to whatever number the owner asks for. It shows at the bottom of Backup and sharing.

**Get the owner's approval first, every time.** Show the change and propose the new number, then wait for a yes before raising `VERSION`. Ask again before merging to `main`, because that publishes the release. A yes to one is not a yes to the other.

When a change to `case-database.html` reaches `main`, `.github/workflows/release.yml` reads `VERSION`, makes a GitHub release with that number and attaches the app file. If the number was already released it stops with an error. Numbers only go from the app to GitHub, so don't renumber releases by hand there.

## Known problems

- Data exists only in one browser on one computer. There is no sync. Moving to another computer means importing a backup.
- Backups pile up as separate files in the downloads folder.
- View-only copies are snapshots and don't update.
- Entries such as `t(14;18)` that were split by an early version stay split until edited by hand.
- In dark mode, the Skin, Bone and soft tissue, and Gastrointestinal labels look alike. The names are still readable.
- The browser tab icon follows the computer's or browser's dark setting, not the app's moon/sun button.
- At about 1280 pixels wide the header and the row of filters are nearly full. Check that each stays on one line when adding anything to it.
- A few automated checks fail now and then: `everything` (damaged browser data, or importing after storage is cleared) and `none-selected`. They passed when repeated, and older versions did the same. The likely cause is that these checks write straight to browser storage, but this was not proven. Run a failed check again before assuming the app is broken. `never-loses-cases` has never lost a case.

## Ideas for later

Offered or discussed, none approved:

- Closing the Add case box after each save
- Brighter, more distinct organ system colors in dark mode
- Quiz mode that hides the diagnosis, for teaching
- An image gallery with representative photos (images must be free of patient labels)
- More categories, such as teaching points, a rating, or a whole-slide image link
- Save / Save as, if the owner changes their mind
