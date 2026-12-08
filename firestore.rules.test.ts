import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const rules = fs.readFileSync('firestore.rules', 'utf8');
const blueprint = JSON.parse(fs.readFileSync('firebase-blueprint.json', 'utf8'));

test('firestore.rules includes default-deny global safety net', () => {
  assert.match(rules, /match \/\{document=\*\*\}\s*\{\s*allow read, write: if false;\s*\}/);
});

test('firestore.rules covers every collection declared in firebase-blueprint.json', () => {
  const paths = Object.keys(blueprint.firestore);
  assert.ok(paths.includes('/rooms/{roomId}'));
  assert.ok(paths.includes('/rooms/{roomId}/photos/{photoId}'));
  assert.ok(paths.includes('/rooms/{roomId}/inquiries/{inquiryId}'));
  assert.ok(paths.includes('/users/{userId}'));
  assert.ok(paths.includes('/users/{userId}/savedRooms/{roomId}'));

  assert.match(rules, /match \/rooms\/\{roomId\}/);
  assert.match(rules, /match \/photos\/\{photoId\}/);
  assert.match(rules, /match \/inquiries\/\{inquiryId\}/);
  assert.match(rules, /match \/users\/\{userId\}/);
  assert.match(rules, /match \/savedRooms\/\{roomId\}/);
});

test('Dirty Dozen guards: verified email, strict key allowlists, terminal state lock, and PII isolation', () => {
  assert.match(rules, /request\.auth\.token\.email_verified == true/);
  assert.match(rules, /isValidRoom\(incoming\(\)\)/);
  assert.match(rules, /isValidRoomPhoto\(incoming\(\), roomId\)/);
  assert.match(rules, /isValidRoomInquiry\(incoming\(\), roomId\)/);
  assert.match(rules, /existing\(\)\.status == 'pending'/);
  assert.match(rules, /incoming\(\)\.status == 'pending'/);
  assert.match(rules, /incoming\(\)\.ownerId == existing\(\)\.ownerId/);
  assert.match(rules, /incoming\(\)\.createdAt == request\.time/);
  assert.match(rules, /incoming\(\)\.updatedAt == request\.time/);
  assert.match(rules, /arr\.size\(\) <= 12/);
  assert.match(rules, /data\.keys\(\)\.hasOnly\(/);
});
