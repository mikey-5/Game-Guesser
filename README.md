# Game Guesser

A daily video game puzzle. Guess the mystery game in 10 tries using clues about
its release year, genres, studio, Metacritic score, PEGI rating and cast. A hint
choice pops up after guesses 5 and 8.

Plain HTML, CSS and JavaScript: there is nothing to install or build, and no
database server. [Node.js](https://nodejs.org) is only needed for the tools below.

## Play it on your computer

```powershell
npm start
```

Then open <http://localhost:4173>.

## Publish it for friends (GitHub Pages)

1. Commit and push to the `main` branch.
2. On GitHub, open the repository's **Settings > Pages**.
3. Under **Build and deployment**, choose **Deploy from a branch**, then `main`
   and `/ (root)`, and save.
4. After a minute or two the game is at
   `https://<your-username>.github.io/Game-Guesser/`.

Free GitHub accounts need the repository to be public for this. Anyone who reads
the files can work out the answers.

If you publish later than planned, change `LAUNCH_DATE` in
[js/config.js](js/config.js) so that day is puzzle #1. Do not change it after
friends start playing.

## How the daily game works

- [data/schedule.json](data/schedule.json) lists one game per day, in a shuffled
  order. Looking at it spoils future answers.
- A new game starts at midnight in each player's local time.
- After the last day the list repeats.
- **Previous days** on the home menu lists every day since `LAUNCH_DATE`, so it
  is empty on launch day.
- Progress for each day is saved in the player's browser.

## Practice games

**Practice** on the home menu offers the games listed in
[data/practice.json](data/practice.json), playable any time and any number of
times. Opening that file spoils them. They were chosen from far down the daily
schedule; to remove the section, empty the list to `[]`.

## Add or change games

Games live in [data/games.json](data/games.json), one per line:

| Field | Meaning |
|---|---|
| `id` | unique, lower-case-with-dashes |
| `title`, `aliases` | what players can type |
| `year` | first release |
| `genres` | 1 to 3 from the list in `js/config.js` |
| `platforms` | 1 or more launch platform families from `js/config.js` (PlayStation, Xbox, Nintendo, PC, Sega, Mobile, Arcade, Other), in that order |
| `series` | the series or franchise name, or `null` for a standalone game |
| `studio`, `parent` | developer, and its parent company or `null` |
| `metacritic` | 1 to 100, or `null` for no score |
| `pegi` | 3, 7, 12, 16, 18, or `null` for not rated |
| `cast` | up to 5 names, `[]` for no voiced cast, `null` if not listed |
| `hints` | `plot`, `gameplay`, `silly`, and `awards` (or `null`) |
| `wikiTitle` | Wikipedia article title, used for checking |

Platforms and series can be proposed from Wikipedia for any game that lacks them. Read the result, because infoboxes also list later ports; "launch" means released in the same calendar year as the first release:

```powershell
node scripts/fetch-categories.mjs
```

Add `--apply` to write them into the data file.

After editing:

```powershell
npm run validate
```

```powershell
npm run check
```

```powershell
npm run schedule
```

- `validate` catches missing fields and hints that give away the title.
- `check` compares the data with Wikipedia and lists differences. Add game ids to
  check only those, for example `node scripts/check-wikipedia.mjs hades`.
- `schedule` adds new games to the end of the schedule, leaving past days alone.

New games join the end of the schedule. To have one come up within the next 30
days instead, give its id (the date is not shown):

```powershell
node scripts/make-schedule.mjs --soon grand-theft-auto-vi
```

Publish within a day of doing this, so that no day players have already had
changes.

Do not remove or rename a game that is already in the schedule.

## Pictures

Covers, studio logos and actor photos are linked from Wikipedia and Wikimedia
Commons; no image files are stored here. After adding games or cast names, run:

```powershell
npm run images
```

This rewrites [data/images.json](data/images.json). To fix or remove a picture,
edit [data/image-overrides.json](data/image-overrides.json) and run it again:
under `covers` (by game id), `logos` (by studio) or `faces` (by actor), give a
`"File:..."` name from Wikipedia, or `null` for no picture. `studioArticles`
points a studio at a differently named article.

**Rights:** actor photos are openly licensed and credited under **Image
credits**. Game covers and many logos belong to their owners. Wikipedia's right
to show them does not extend to this site, so remove any picture an owner asks
you to.

See [docs/data-notes.md](docs/data-notes.md) for the rules behind the data and
what is still unconfirmed.

## Settings

Yellow ranges, the number of guesses and when hints unlock are in
[js/config.js](js/config.js). If you change them, update the How to Play text in
[index.html](index.html) too.

## Background themes

Players pick a background with the 🎨 button. The default stands still; motion is
opt-in because it uses more graphics power. Every other theme is a static picture
made of gradients and small inline SVGs in [css/themes.css](css/themes.css), with no
animation and nothing loaded from other sites.

The five scenes are inspired by a mood, not copied from any game or brand: no
logos, characters, artwork, fonts or game names. Keep to that when adding more.

To add a theme, list it in [js/themes.js](js/themes.js) and style
`html[data-theme='<id>']` (and the matching `.theme-preview[data-preview='<id>']`
in the picker) in [css/themes.css](css/themes.css).

Clicking anywhere outside a pop-up box closes it ([js/dialogs.js](js/dialogs.js)).

## Updates reaching players

For a few minutes after a publish, a browser can hold a mix of old and new
files. [js/update-check.js](js/update-check.js) notices when the files a page
loaded differ from the published ones and asks the player to refresh. Add any new
page, style or script file to its `APP_FILES` list; a test fails if you forget.

## Tests

```powershell
npm test
```
