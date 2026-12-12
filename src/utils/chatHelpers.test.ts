import test from 'node:test';
import assert from 'node:assert/strict';
import { INITIAL_CATEGORIES, INITIAL_ORDERS } from '../data/seedData';
import {
  MAX_CHAT_MESSAGE_LENGTH,
  MAX_HISTORY_TURNS,
  buildLiveContextSummary,
  sanitizeChatHistory,
  validateChatInput,
} from './chatHelpers';

test('validateChatInput rejects blank or oversized messages and trims valid input', () => {
  assert.equal(validateChatInput('   ').valid, false);
  assert.equal(validateChatInput('a'.repeat(MAX_CHAT_MESSAGE_LENGTH + 1)).valid, false);

  const ok = validateChatInput('  How much for a bespoke dress shirt?  ');
  assert.equal(ok.valid, true);
  assert.equal(ok.trimmed, 'How much for a bespoke dress shirt?');
});

test('sanitizeChatHistory strips leading model greeting, drops invalid turns, and caps length', () => {
  const result = sanitizeChatHistory([
    { role: 'model', text: 'Welcome to Tailergram!' },
    { role: 'user', text: 'Hello' },
    { role: 'invalid', text: 'Ignored' },
    { role: 'model', text: 'Hi there, how can I help?' },
    { role: 'user', text: '   ' },
    { role: 'user', text: 'Track #TG1001' },
  ]);

  assert.deepEqual(result, [
    { role: 'user', text: 'Hello' },
    { role: 'model', text: 'Hi there, how can I help?' },
    { role: 'user', text: 'Track #TG1001' },
  ]);

  const manyTurns = Array.from({ length: MAX_HISTORY_TURNS + 6 }, (_, idx) => ({
    role: idx % 2 === 0 ? 'user' : 'model',
    text: `Turn ${idx}`,
  }));
  const capped = sanitizeChatHistory(manyTurns);
  assert.ok(capped.length <= MAX_HISTORY_TURNS);
  assert.equal(capped[0].role, 'user');
});

test('buildLiveContextSummary includes garment prices and order stages while excluding PII', () => {
  const summary = buildLiveContextSummary(INITIAL_ORDERS, INITIAL_CATEGORIES, 'customer');

  assert.match(summary, /Bespoke Dress Shirt/);
  assert.match(summary, /#TG1001/);
  assert.match(summary, /Active registered profile role: customer/);

  // Ensure customer phone numbers, emails, and full street addresses are never leaked into prompt context
  for (const order of INITIAL_ORDERS) {
    assert.equal(summary.includes(order.customerPhone), false);
    assert.equal(summary.includes(order.customerEmail), false);
    assert.equal(summary.includes(order.pickupAddress), false);
  }
});
