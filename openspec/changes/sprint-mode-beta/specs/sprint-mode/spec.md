## ADDED Requirements

### Requirement: 30-second round
A Sprint round SHALL last 30 seconds. A countdown in whole seconds SHALL stay visible for the whole round.

#### Scenario: Round starts
- **WHEN** a Sprint round begins
- **THEN** the timer shows 30 and starts counting down

#### Scenario: Round ends
- **WHEN** the timer reaches 0
- **THEN** further taps are ignored and the game moves to the results screen with the final score

### Requirement: Scoring
Each boop SHALL add 1 point. The current score SHALL be shown during the round.

#### Scenario: Score increments
- **WHEN** the player boops the nose
- **THEN** the score shown goes up by 1

### Requirement: Dog speeds up as the round goes on
The dog's movement speed SHALL increase steadily from a start speed to an end speed over the 30 seconds. Both speeds SHALL be set in one config file, so they can be tuned after playtesting without changing game code.

#### Scenario: Speed at start and end
- **WHEN** the round starts, and again when 1 second remains
- **THEN** the dog moves at the configured start speed, and then at close to the configured end speed

#### Scenario: Speed only rises
- **WHEN** time passes during a round
- **THEN** the dog's speed never drops

### Requirement: Photo changes during a round
After a boop, the game SHALL be able to switch to a different photo of the same dog, so the round does not show one picture for 30 seconds. The new photo's nose hitbox SHALL be the active one from the moment it appears.

#### Scenario: Photo swap after a boop
- **WHEN** the player boops and the dog has more than one photo
- **THEN** the next photo shown may differ, and its own nose position is used for the hitbox

### Requirement: Round pauses when the tab is hidden
If the page is hidden (the app is switched or the phone is locked), the round SHALL pause and SHALL resume when the page is visible again.

#### Scenario: Player switches apps mid-round
- **WHEN** the page becomes hidden with 12 seconds left
- **THEN** the timer stops, and it resumes from 12 seconds when the page is visible again
