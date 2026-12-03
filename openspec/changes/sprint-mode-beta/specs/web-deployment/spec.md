## ADDED Requirements

### Requirement: Plays in a phone browser
The game SHALL be playable in current iOS Safari and Android Chrome, in portrait orientation, and in a desktop browser. It SHALL scale to fill the screen without scrolling, and taps SHALL NOT zoom or scroll the page.

#### Scenario: Phone portrait
- **WHEN** the game is opened on a phone in portrait
- **THEN** it fills the screen and a double tap on the nose does not zoom the page

#### Scenario: Desktop
- **WHEN** the game is opened in a desktop browser
- **THEN** it is centred, scaled to fit, and playable with a mouse

### Requirement: Loads quickly on a phone
All photos SHALL be resized and compressed to WebP. The first load SHALL be under 3 MB in total. Files that are downloaded only when a player asks for them (such as the background-removal model) SHALL NOT count toward the first load.

#### Scenario: First load size
- **WHEN** the deployed game is loaded with an empty cache
- **THEN** the total transferred size is under 3 MB

### Requirement: Public static deploy
The game SHALL be deployed as a static site to GitHub Pages from the GitHub repository. Each push to the main branch SHALL publish the new build.

#### Scenario: Push to main
- **WHEN** a commit is pushed to main
- **THEN** the build runs and the public link serves the new version

### Requirement: Security baseline
The deployed page SHALL include a Content Security Policy that allows scripts, images, and audio from its own origin only. WebAssembly compiled from the game's own files MAY be allowed (`'wasm-unsafe-eval'`); JavaScript `eval` SHALL NOT be. It SHALL include no third-party trackers or analytics. The repository SHALL contain no secrets or keys. `npm audit` SHALL report no high or critical issues at release.

#### Scenario: CSP blocks outside scripts
- **WHEN** the page tries to load a script from another origin
- **THEN** the browser blocks it

### Requirement: Photo location data stripped
Every photo SHALL have its EXIF data, including GPS location, removed before it is committed to the repository.

#### Scenario: Check a committed photo
- **WHEN** any photo in the repository is inspected for metadata
- **THEN** it has no GPS or other EXIF data
