# Notes on the game data

Last full check: 1 December 2026, using `node scripts/check-wikipedia.mjs`.

**These notes name games that can be daily answers, but not when each one comes up.**

## What the check covers

For every game it compares the release year, developer, Metacritic score, cast
names and award wording with Wikipedia, and the PEGI rating with Wikidata where
Wikidata has one. Hint wording (plot, gameplay, terrible description) is not
checked against any source. Finding an award name in an article does not prove
the exact claim.

## Rules used

- **Year:** first full release. Where a game became well known in early access
  (for example Palworld), that year is used.
- **Metacritic:** the original version. Old games whose only score belongs to a
  later re-release show "No score".
- **PEGI:** the original rating. Games older than PEGI use a later re-release.
- **Cast:** a selection, not the full credits. An empty list (`[]`) means no
  voiced cast. `null` means the names are not listed here, which covers many
  games that do have voice acting.

## Differences left in place

| Game | Ours | Source says | Why |
|---|---|---|---|
| Spyro the Dragon | Metacritic 85 | no score in article | **Unconfirmed** |
| Resident Evil 2 (2019) | Nick Apostolides, Stephanie Panisello | not named | **Unconfirmed** |
| Amnesia: The Dark Descent | Richard Topping | not named | **Unconfirmed** |
| Fable, Half-Life 2, Hotline Miami, Little Nightmares, Mortal Kombat, No Man's Sky, Viva Piñata, Fez, Psychonauts 2, World of Warcraft, Pokémon Red and Blue | PEGI | Wikidata differs | **Worth checking at pegi.info** |
| Minecraft | 2011 | 2009 | Early public version |
| Palworld | 2024 | 2026 | Early access year |
| Super Mario Bros., Super Mario World, A Link to the Past, Sonic, Final Fantasy VI, Chrono Trigger, Myst | No score | re-release scores | Original version rule |
| Ico, Shadow of the Colossus, Persona 5, Prey, SoulCalibur | usual studio name | a team or branch name | Same studio |
| A Short Hike, Tetris, Return of the Obra Dinn, Papers, Please | creator or company | no developer match | Formatting |

## PEGI ratings with nothing to compare against

49 games have no PEGI entry on Wikidata, so their ratings are unchecked. Run the
check script to list them.
