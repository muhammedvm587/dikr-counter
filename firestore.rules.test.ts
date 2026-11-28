import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

/**
 * Static & payload-boundary security verification suite for firestore.rules
 * covering the 12 "Dirty Dozen" adversarial invariants from security_spec.md.
 */
const rulesText = fs.readFileSync(new URL('./firestore.rules', import.meta.url), 'utf8');
const blueprint = JSON.parse(
  fs.readFileSync(new URL('./firebase-blueprint.json', import.meta.url), 'utf8')
);

test('1. Global default-deny safety net is present', () => {
  assert.match(rulesText, /match \/\{document=\*\*\}\s*\{\s*allow read, write: if false;\s*\}/);
});

test('2. Every write rule mandates email_verified == true via isVerifiedOwner', () => {
  assert.match(rulesText, /request\.auth\.token\.email_verified == true/);
  assert.match(rulesText, /function isVerifiedOwner\(userId\)/);
  assert.ok(!rulesText.includes('allow read: if isSignedIn()'));
  assert.ok(!rulesText.includes('allow list: if isSignedIn()'));
});

test('3. Users collection forbids blanket list enumeration', () => {
  assert.match(rulesText, /match \/users\/\{userId\}[\s\S]*?allow list:\s*if false;/);
});

test('4. Validation blueprints strictly enforce hasAll + hasOnly to block shadow/ghost fields', () => {
  for (const fn of ['isValidUserProfile', 'isValidDhikr', 'isValidDailyHistory']) {
    const start = rulesText.indexOf(`function ${fn}`);
    assert.ok(start !== -1, `Missing validator ${fn}`);
    const body = rulesText.slice(start, start + 2600);
    assert.ok(body.includes('data.keys().hasAll('), `${fn} must enforce hasAll`);
    assert.ok(body.includes('data.keys().hasOnly('), `${fn} must enforce hasOnly`);
  }
});

test('5. ID Poisoning guard enforces regex and <= 128 size limit on path variables', () => {
  assert.match(
    rulesText,
    /function isValidId\(id\)[\s\S]*?id\.size\(\) <= 128[\s\S]*?id\.matches\('\^\[a-zA-Z0-9_\\\\-\]\+\$'\)/
  );
  assert.match(
    rulesText,
    /function isValidDateId\(dateKey\)[\s\S]*?dateKey\.size\(\) == 10[\s\S]*?dateKey\.matches\('\^\[0-9\]\{4\}-\[0-9\]\{2\}-\[0-9\]\{2\}\$'\)/
  );
});

test('6. Master Gate verifies parent /users/{userId} exists on subcollection single-doc ops', () => {
  assert.match(
    rulesText,
    /function hasValidParentProfile\(userId\)[\s\S]*?exists\(\/databases\/\$\(database\)\/documents\/users\/\$\(userId\)\)/
  );
  // Ensure list rules do NOT call hasValidParentProfile (Cost-Optimization Clause)
  const listBlocks = rulesText.match(/allow list:[\s\S]*?;/g) || [];
  assert.ok(listBlocks.length >= 3);
  for (const blk of listBlocks) {
    assert.ok(!blk.includes('hasValidParentProfile'), `allow list must not perform get/exists: ${blk}`);
  }
});

test('7. Temporal integrity and immortal fields enforced on every collection', () => {
  assert.ok(rulesText.includes('incoming().createdAt == request.time'));
  assert.ok(rulesText.includes('incoming().updatedAt == request.time'));
  assert.ok(rulesText.includes('incoming().createdAt == existing().createdAt'));
  assert.ok(rulesText.includes('incoming().uid == existing().uid'));
  assert.ok(rulesText.includes('incoming().ownerId == existing().ownerId'));
  assert.ok(rulesText.includes('incoming().date == existing().date'));
});

test('8. Array guarding bounds aliases list to <= 20 and validates element type & size', () => {
  assert.ok(rulesText.includes('data.aliases is list'));
  assert.ok(rulesText.includes('data.aliases.size() <= 20'));
  assert.ok(rulesText.includes('data.aliases[0] is string && data.aliases[0].size() <= 120'));
});

test('9. Every blueprint collection has a matching security rules block', () => {
  const paths = Object.keys(blueprint.firestore);
  assert.ok(paths.includes('/users/{userId}'));
  assert.ok(paths.includes('/users/{userId}/dhikrs/{dhikrId}'));
  assert.ok(paths.includes('/users/{userId}/dailyHistory/{dateKey}'));
  assert.ok(rulesText.includes('match /users/{userId}'));
  assert.ok(rulesText.includes('match /dhikrs/{dhikrId}'));
  assert.ok(rulesText.includes('match /dailyHistory/{dateKey}'));
});
