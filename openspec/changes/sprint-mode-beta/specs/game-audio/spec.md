## ADDED Requirements

### Requirement: Boop sound
Each boop SHALL play a short boop sound effect, unless audio is muted. Each play SHALL vary its pitch randomly by up to ±8% so repeated boops do not sound identical, and SHALL rise a step with the boop streak (see nose-boop). Overlapping boops SHALL each play the sound without cutting off the game. The sneeze reaction SHALL play its own short sneeze sound.

#### Scenario: Boop with sound on
- **WHEN** audio is not muted and the player boops
- **THEN** the boop sound plays at a slightly varied pitch

#### Scenario: Rapid boops overlap
- **WHEN** the player boops 3 times within 300 ms
- **THEN** 3 boop sounds play, overlapping

### Requirement: Mute toggle always available
A mute button SHALL be visible on the start screen, during a round, and on the results screen. It SHALL mute and unmute all game audio, and its icon SHALL show the current state. The button SHALL be at least 44 × 44 CSS pixels and SHALL NOT count as a boop or a miss.

#### Scenario: Mute mid-round
- **WHEN** the player taps the mute button during a round
- **THEN** all audio stops, the icon shows muted, and the score and timer are unaffected

#### Scenario: Mute is remembered
- **WHEN** the player mutes and then reloads the page
- **THEN** the game starts muted

### Requirement: Sprint music (stretch goal)
If the music track is ready, Sprint mode SHALL play a chiptune arrangement of *In the Hall of the Mountain King*, and SHALL raise its playback rate as the dog speeds up. The arrangement SHALL be the project owner's own, or one she approves that was made for this project (Dec 4: rendered in code by Claude, `npm run music`, approved by her the same evening). No third-party recordings SHALL be used.

#### Scenario: Tempo follows speed
- **WHEN** the dog's speed rises during a round
- **THEN** the music's playback rate rises with it, from 1.0× at the start up to the configured maximum

#### Scenario: Music missing
- **WHEN** no music file is present in the build
- **THEN** the round plays normally without music

### Requirement: Sound plays on iPhone like video does
On browsers that support it (Safari 17+ on iPhone), the game SHALL ask for a media playback audio session, so sound plays even when the ring/silent switch is on silent, including in headphones, as it does on video sites. The game's own mute button SHALL still silence it.

#### Scenario: iPhone on silent
- **WHEN** the player's iPhone is on silent, the volume is up, and the game is not muted
- **THEN** boops play their sound
