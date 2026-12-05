## ADDED Requirements

### Requirement: Title logo
The start screen SHALL show the title logo as an image at the top of the screen, scaled to fit the screen width on phones and desktop.

#### Scenario: Phone portrait
- **WHEN** the start screen loads on a phone in portrait orientation
- **THEN** the whole logo is visible at the top without being cropped

### Requirement: Tek pops up to invite play
Below the logo, Tek SHALL pop up in random spots, like whack-a-mole, with a speech bubble. The first pop-up SHALL say how to play ("Boop my nose to play!"), and each later pop-up SHALL alternate it with "Wanna play? Let's go!". Each pop-up spot SHALL be fully on screen and SHALL NOT overlap the logo.

#### Scenario: Tek moves between spots
- **WHEN** Tek has been visible in one spot for her pop-up time
- **THEN** she hides and pops up in a different random spot

### Requirement: Tapping Tek starts the game
Tapping Tek anywhere on her photo SHALL start a Sprint round with the selected dog. Taps on empty space on the start screen SHALL do nothing.

#### Scenario: Start a round
- **WHEN** the player taps Tek on the start screen
- **THEN** a Sprint round begins with the dog selected in the dog picker

#### Scenario: Tap on empty space
- **WHEN** the player taps outside Tek
- **THEN** the start screen stays as it is

### Requirement: Audio unlocks on the first tap
The first tap on the start screen SHALL unlock browser audio, so sounds can play in the round that follows on iOS Safari and Android Chrome.

#### Scenario: First boop sound on iOS
- **WHEN** the player taps Tek to start and then boops in the round
- **THEN** the boop sound plays (unless audio is muted)

### Requirement: Dog picker
The start screen SHALL show a dog picker listing the built-in dogs, any dogs the player added, and a "Random" option, which is the default. It SHALL include the "Add your dog" button. The last choice SHALL be remembered on the device.

#### Scenario: Pick your own dog
- **WHEN** the player selects their dog in the picker and taps Tek
- **THEN** the round uses their dog

#### Scenario: First visit
- **WHEN** the player opens the game for the first time
- **THEN** "Random" is selected and "Add your dog" is visible without scrolling
