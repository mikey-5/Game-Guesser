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

## Added since that check

**Grand Theft Auto VI** (checked 1 December 2026, no differences). Its
Metacritic score of 99 is only days old and may change. It has no awards hint.

**40 more games** from series that were missing (sports, mobile and online,
strategy, shooters, Nintendo, anime fighting and recent releases), checked the
same day. Differences left in place:

| Game | Ours | Source says | Why |
|---|---|---|---|
| FIFA 23 | EA Canada | EA Vancouver | Same studio, matching other entries |
| Medal of Honor: Allied Assault, RollerCoaster Tycoon | studio name | list formatting or console port studio | Original developer |
| RollerCoaster Tycoon, Yoshi's Island | No score | re-release or port score | Original version rule |
| Quake | 94 | not read by the script | Confirmed by eye in the article |

12 of them have no PEGI rating on Wikidata. Roblox's PEGI rating (7) is the one
most likely to be out of date, so check it at pegi.info.

**Blue Prince, Peak and Star Wars Episode I: Racer** (added 2 December 2026) had
no differences from Wikipedia. Blue Prince's PEGI 3 comes from shop listings and
Peak's PEGI 7 is **unconfirmed**, so check both at pegi.info. Blue Prince's cast
is not listed.

**39 more games** (added 8 December 2026): racing, superhero and a mix of RPG,
strategy, indie and classic games. Checked against Wikipedia the same day, with
no differences beyond these. PEGI ratings with no Wikidata entry are from memory
and worth checking at pegi.info: WipEout 2097, Project Gotham Racing 2,
TrackMania Nations Forever, Dead by Daylight, Dave the Diver, Final Fantasy
Tactics, Chrono Cross, Street Fighter III: 3rd Strike, XCOM 2 and Marvel's Avengers.

| Game | Ours | Source says | Why |
|---|---|---|---|
| TrackMania Nations Forever | 2008 | 2006 | Forever is the 2008 release of Nations |
| Mega Man X, Super Mario RPG, Crazy Taxi | No score | port or remake scores | Original version rule |
| Diablo IV | Blizzard Entertainment | named teams | Same studio |

## Platforms and series (added 8 December 2026)

**Platforms** are the families a game launched on, meaning released in the same
calendar year as its first release, so a Switch port two years later does not
count. They were proposed from Wikipedia, then every game was read through and
about 70 were corrected by hand. Games first released as early access or on
long-forgotten computers can be debatable (Tetris is "Other").

**Series** is the franchise name. It follows Wikipedia, tidied so related games
agree (Super Mario RPG sits with Super Mario) and with a few added by hand where
a series is obvious but Wikipedia's box is empty (Elden Ring, Hades, Death
Stranding). Spin-offs keep their own names, so Mario Kart and Super Mario do not
match. The Wikipedia check lists four differences left on purpose: Nier: Automata
("Nier", not Drakengard), Super Mario RPG ("Super Mario"), Yoshi's Island
("Yoshi") and Tetris (platform "Other").

## Pictures

Checked by eye on 1 December 2026, including those for the 40 added games: every
logo, actor photo and cover. Some covers are the game's wordmark, as shown on Wikipedia. About a
quarter of actors have no openly licensed photo and show initials; studios with
no logo show their name. A studio that was renamed or closed may show the logo of
the article Wikipedia redirects to.

## PEGI ratings with nothing to compare against

49 games have no PEGI entry on Wikidata, so their ratings are unchecked. Run the
check script to list them.

**103 more games** (added 2 December 2026): mostly fighting, Nintendo and
Pokémon, racing, Souls-likes, action RPGs and big releases from 2008 onwards.
No indie or mobile games. Checked against Wikipedia the same day. Where the
article lists several platform scores, one of those is used. PEGI ratings were
matched to Wikidata where it had one. Differences left in place:

| Game | Ours | Source says | Why |
|---|---|---|---|
| Dishonored 2 | Arkane Studios | Arkane Lyon | Same studio, matching Dishonored |
| Tekken Tag Tournament 2 | Bandai Namco Studios | Namco Bandai Games | Same company, matching other entries |
| God of War III | T.C. Carson | not named in the article | Spacing of the name; he voices Kratos |
| Spore | 84 | no score in the article | **Unconfirmed** |
| Stellar Blade, Xenoblade Chronicles 3 | cover set by hand | check script does not read their infobox | Fixed in `data/image-overrides.json` |

32 of them have no PEGI rating on Wikidata, and those ratings come from memory.
The ones most likely to be out of date are Assassin's Creed Origins, Jedi:
Survivor, Tekken 7 and Mirror's Edge, so **check them at pegi.info**.
