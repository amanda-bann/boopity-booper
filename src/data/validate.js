// Validation for dog data, used for both built-in dogs (dogs.json) and player dogs.

const inUnit = (v) => typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= 1;

export function validatePhoto(photo) {
  const errors = [];
  if (!photo || typeof photo !== 'object') return ['photo is not an object'];
  if (typeof photo.key !== 'string' || !photo.key) errors.push('missing key');
  if (!photo.src && !photo.blob) errors.push('missing image (src or blob)');
  const n = photo.nose;
  if (!n || typeof n !== 'object') {
    errors.push('missing nose');
  } else {
    for (const k of ['x', 'y', 'r']) {
      if (!inUnit(n[k])) errors.push(`nose.${k} must be a number from 0 to 1 (got ${JSON.stringify(n[k])})`);
    }
    if (inUnit(n.r) && n.r === 0) errors.push('nose.r must be above 0');
  }
  return errors;
}

/**
 * Returns { dog, problems }. `dog` is a copy with only valid photos, or null when
 * the dog cannot be used at all (no consent, no name, no valid photos).
 */
export function validateDog(dog) {
  const problems = [];
  const label = dog && typeof dog.name === 'string' && dog.name ? dog.name : '(unnamed dog)';
  if (!dog || typeof dog !== 'object') return { dog: null, problems: ['dog entry is not an object'] };
  if (typeof dog.id !== 'string' || !dog.id) problems.push(`${label}: missing id`);
  if (typeof dog.name !== 'string' || !dog.name.trim()) problems.push(`${label}: missing name`);
  if (dog.consent !== true) problems.push(`${label}: owner consent is not recorded (consent must be true)`);
  const photos = Array.isArray(dog.photos) ? dog.photos : [];
  if (!Array.isArray(dog.photos)) problems.push(`${label}: photos must be a list`);

  const good = [];
  photos.forEach((p, i) => {
    const errs = validatePhoto(p);
    if (errs.length) problems.push(...errs.map((e) => `${label} photo ${i + 1}: ${e}`));
    else good.push(p);
  });
  if (!good.length) problems.push(`${label}: no usable photos`);

  const fatal =
    typeof dog.id !== 'string' || !dog.id || typeof dog.name !== 'string' || !dog.name.trim() ||
    dog.consent !== true || !good.length;
  return { dog: fatal ? null : { ...dog, photos: good }, problems };
}

/** Validate a list of dogs. Returns { dogs, problems } with only usable dogs kept. */
export function validateDogs(list) {
  const problems = [];
  const dogs = [];
  if (!Array.isArray(list)) return { dogs, problems: ['dog data must be a list'] };
  const seen = new Set();
  for (const entry of list) {
    const { dog, problems: p } = validateDog(entry);
    problems.push(...p);
    if (!dog) continue;
    if (seen.has(dog.id)) {
      problems.push(`${dog.name}: duplicate id "${dog.id}"`);
      continue;
    }
    seen.add(dog.id);
    dogs.push(dog);
  }
  return { dogs, problems };
}
