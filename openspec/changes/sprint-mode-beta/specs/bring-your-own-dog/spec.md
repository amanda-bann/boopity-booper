## ADDED Requirements

### Requirement: Add your own dog
The start screen SHALL offer an "Add your dog" button. It SHALL open the device's photo picker, which on phones also offers the camera. It SHALL accept JPEG, PNG, WebP, and the HEIC photos that phones convert on selection.

#### Scenario: Pick a photo on a phone
- **WHEN** the player taps "Add your dog" and chooses a photo from their library or camera
- **THEN** the photo opens in the nose-marking step

#### Scenario: Unsupported or broken file
- **WHEN** the chosen file is not an image the browser can decode
- **THEN** the game shows a friendly message ("That photo didn't work — try another") and stays on the start screen

### Requirement: Photo never leaves the device
A player's photo SHALL be processed and stored only in the browser. The game SHALL NOT send the photo, the nose position, or the dog's name over the network.

#### Scenario: Network check while adding a dog
- **WHEN** a dog is added, saved, and played while network requests are monitored
- **THEN** no request carries the image or its data

### Requirement: Photo is cleaned and resized on the device
Before a photo is stored, the game SHALL re-encode it at no more than 720 px on the long side, with the correct orientation. Re-encoding SHALL remove all EXIF data, including GPS location. The original file SHALL NOT be stored.

#### Scenario: Phone photo with GPS data
- **WHEN** the player adds a 4032 × 3024 photo that contains GPS data
- **THEN** the stored image is at most 720 px on the long side, is the right way up, and has no EXIF data

### Requirement: Crop the photo
After choosing a photo, the player SHALL be able to crop it by dragging and resizing a frame (with a pinch on touch screens), so the dog fills the picture. The crop SHALL be applied before the photo is stored.

#### Scenario: Crop a wide photo
- **WHEN** the player picks a photo where the dog is small and drags the frame around the dog
- **THEN** the next step shows only the cropped area, and the stored photo is the cropped one

### Requirement: Remove the background (optional)
*Deferred for the beta (Amanda, Dec 4, 2026): the beta is crop-only and the button is hidden (`BG_REMOVE_ENABLED = false`), so nothing downloads. The code stays, to switch on after the beta.*

The player SHALL be able to remove the photo's background on the device with one button, see the result, and undo it. The background-removal files SHALL be downloaded only when the player asks for them, SHALL be served from the game's own site, and SHALL NOT send the photo anywhere. If background removal fails or is unavailable, the player SHALL be able to continue with the cropped photo.

#### Scenario: Remove and keep
- **WHEN** the player taps "Remove background"
- **THEN** a cut-out of the dog is shown, and the player can keep it or undo it

#### Scenario: Removal unavailable
- **WHEN** the background-removal files fail to load
- **THEN** the game says so in one line, and the player continues with the cropped photo

#### Scenario: Not part of the first load
- **WHEN** the game loads and the player never taps "Remove background"
- **THEN** none of the background-removal files are downloaded

### Requirement: Mark the nose
The player SHALL mark the nose by tapping it on the photo. The game SHALL show the hitbox as a circle that the player can move by tapping again, and resize with a slider or pinch. The hitbox SHALL use the same 44 CSS px minimum as the built-in dogs. Saving SHALL NOT be possible until a nose is marked.

#### Scenario: Mark and adjust
- **WHEN** the player taps the nose, then taps a slightly different spot
- **THEN** the circle moves to the new spot

#### Scenario: Test boop before saving
- **WHEN** the player taps "Try it" after marking the nose
- **THEN** a tap inside the circle shows the boop reaction, so the player can check the mark

### Requirement: Name the dog
The player SHALL be able to name the dog, with up to 20 characters, defaulting to "Your dog". The name SHALL always be shown as plain text and never interpreted as markup.

#### Scenario: Name with markup characters
- **WHEN** the player names the dog `<b>Rex</b>`
- **THEN** the game shows the literal text `<b>Rex</b>` wherever the name appears

### Requirement: Saved on the device
Added dogs SHALL be saved in the browser's local storage (IndexedDB), so they are still there on the next visit. The game SHALL keep up to 5 player dogs, with one photo each. If saving fails or the limit is reached, the game SHALL tell the player instead of failing silently.

#### Scenario: Return visit
- **WHEN** the player adds a dog, closes the browser, and opens the game again
- **THEN** their dog is still available to play

#### Scenario: Sixth dog
- **WHEN** the player already has 5 dogs and tries to add another
- **THEN** the game asks them to remove one first

### Requirement: Remove your dog
The player SHALL be able to delete any dog they added. Deleting SHALL remove its photo and data from the device.

#### Scenario: Delete a dog
- **WHEN** the player deletes their dog and confirms
- **THEN** the dog no longer appears, and its image is gone from storage

### Requirement: Play with your dog
A player's dog SHALL play in Sprint mode exactly like a built-in dog, using its own nose hitbox.

#### Scenario: Sprint round with your dog
- **WHEN** the player picks their dog and starts a round
- **THEN** their photo moves and speeds up, and boops on their marked nose score points
