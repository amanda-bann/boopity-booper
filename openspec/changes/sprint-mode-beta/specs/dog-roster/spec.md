## ADDED Requirements

### Requirement: Dog data lives in one data file
All dog and photo data SHALL be stored in one data file. Each dog SHALL have a name and a list of photos. Each photo SHALL have an image path and a nose position, given as x and y fractions (0–1) of the image's width and height, plus a nose radius as a fraction of the image width.

#### Scenario: Adding a photo
- **WHEN** a new photo entry with an image path and nose position is added to the data file
- **THEN** the game uses it without any code changes

#### Scenario: Invalid entry
- **WHEN** a photo entry is missing its nose position, or a value is outside 0–1
- **THEN** the build or startup check reports the bad entry and the game does not use it

### Requirement: Beta roster
The beta SHALL ship Tek and Snorri, each with at least 3 and at most 8 photos. Every photo SHALL show the dog looking toward the camera with the nose clearly visible. Built-in photos SHALL be background-removed cut-outs with a transparent background, chosen and checked by the project owner.

#### Scenario: Roster at beta
- **WHEN** the beta build loads
- **THEN** Tek and Snorri are both available, and each has 3–8 cut-out photos with nose positions

#### Scenario: Cut-out on the game background
- **WHEN** a built-in dog photo is shown during a round
- **THEN** the game background shows around the dog, with no rectangular photo edge

### Requirement: Dog chosen for each round
Each Sprint round SHALL use one dog for the whole round: the dog selected in the start screen picker. If "Random" is selected, the dog SHALL be picked at random from the built-in dogs and the player's own dogs.

#### Scenario: Random dog
- **WHEN** a Sprint round starts with "Random" selected
- **THEN** one dog is chosen, and only that dog's photos appear during the round

### Requirement: One dog model for built-in and player dogs
Built-in dogs from the data file and dogs the player added SHALL use the same dog-and-photo structure (name, photos, nose x/y/r fractions), so the game treats them the same way.

#### Scenario: Player dog passes validation
- **WHEN** a player dog is loaded from device storage
- **THEN** it passes the same validation as a built-in dog, and an invalid one is skipped instead of crashing the game

### Requirement: Owner consent is recorded
Every dog in the roster SHALL have its owner's OK for use in a publicly shared game recorded before the dog's photos are committed to the repository.

#### Scenario: Dog without consent
- **WHEN** the owner of a dog has not given their OK
- **THEN** that dog's photos are not added to the repository
