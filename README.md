# FrameLab Coach join page

Published with GitHub Pages at https://namrahkram.github.io.

- `.well-known/apple-app-site-association` tells iPhones and iPads that
  links under `/coach/join` belong to FrameLab Coach, so tapping one opens
  the app instead of this website.
- `coach/join/index.html` is what shows if a link opens in a browser
  anyway: an Open in FrameLab Coach button, and help for people who don't
  have the app yet.
- `.nojekyll` makes GitHub Pages publish the `.well-known` folder.

`INSTALL_URL` in `coach/join/index.html` is where people without the app
get it: the TestFlight public link for now, the App Store link later
(change `INSTALL_LABEL` too). The app's `ProgramSharing.installURL` should
match.

# FrameLab Coach home page

`coach/index.html` (styles in `coach/home.css`) is the Coach marketing page at
https://namrahkram.github.io/coach/, built like `framelab/`: same dark teal
grid, Barlow Condensed and Inter.

## Screenshots

Every device on the page shows `coach/img/<name>.png` if that file exists,
and a dashed placeholder naming the file if it doesn't. Save these into
`coach/img/` with exactly these names (PNG, full resolution is fine):

| File | Device | Screen |
| --- | --- | --- |
| `scoring-ipad.png` | iPad, landscape | Scoring a Squad game: scoresheet and pin deck |
| `bakers-ipad.png` | iPad, landscape | A Baker game with the Bakers column |
| `championship-ipad.png` | iPad, landscape | The Championship Baker (Holiday Classic) |
| `practice-ipad.png` | iPad, landscape | A practice with its drills |
| `observations-ipad.png` | iPad, landscape | Coach Observations |
| `stats-mac.png` | Mac window | Stats, Team view (a window capture is shown on a desktop inside the laptop) |
| `home-iphone.png` | iPhone | Home with Up Next |
| `lineup-iphone.png` | iPhone | Start Game lineup, mid-drag |
| `results-iphone.png` | iPhone | Match Results peek with opponent bowler scores |
| `leaves-iphone.png` | iPhone | Leave detail with Impact to Score |
| `records-iphone.png` | iPhone | Program Records for a squad |
| `card-match.png` | Share card, 4:5 Post | Match Recap |
| `card-player.png` | Share card, 4:5 Post | Player of the Match |
| `card-tournament.png` | Share card, 4:5 Post | Tournament Recap |
| `season-pdf.png` | Paper, 8.5 x 11 | A season summary PDF page |

Use demo bowlers, or get permission, before showing students' real names.

## Updates

The Updates section lists builds newest first. For each new build, add an
`<li>` at the top of the first `<ol class="timeline">`, move `class="latest"`
and the Latest tag to it, and move the oldest one into Earlier builds.
