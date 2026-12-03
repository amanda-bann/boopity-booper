## ADDED Requirements

### Requirement: Show the final score
When a Sprint round ends, the results screen SHALL show the number of boops from that round in large text, together with the dog that was played.

#### Scenario: Round ends with 23 boops
- **WHEN** a round ends with a score of 23
- **THEN** the results screen shows "23 boops" and the dog's name

### Requirement: Play again or go home
The results screen SHALL offer a "Play again" button that starts a new Sprint round, and a "Home" button that returns to the start screen. Both buttons SHALL be at least 44 × 44 CSS pixels.

#### Scenario: Play again
- **WHEN** the player taps "Play again"
- **THEN** a new Sprint round starts with the score at 0 and the timer at 30

#### Scenario: Back to start
- **WHEN** the player taps "Home"
- **THEN** the start screen is shown

### Requirement: Guard against accidental taps
The results screen buttons SHALL ignore taps for the first 500 ms after the screen appears, so a late tap from the round does not skip the results.

#### Scenario: Late tap from the round
- **WHEN** the player taps within 500 ms of the results screen appearing
- **THEN** no button is triggered
