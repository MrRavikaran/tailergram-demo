import type {
  GarmentCategory,
  RegistrationRole,
  TailoringOrder,
} from '../types/tailergram';
import { formatINR, getStageMeta } from './tailergramLogic';

export type ChatRole = 'user' | 'model';
export type ChatPersonaId = 'concierge' | 'master_tailor';

export interface ChatMessage {
  id: string;
  role: ChatRole;
  text: string;
  timestamp: string;
}

export interface SanitizedHistoryTurn {
  role: ChatRole;
  text: string;
}

export const MAX_CHAT_MESSAGE_LENGTH = 2000;
export const MAX_HISTORY_TURNS = 20;

export function validateChatInput(rawInput: string): {
  valid: boolean;
  trimmed: string;
  error?: string;
} {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    return { valid: false, trimmed: '', error: 'Please type a message before sending.' };
  }
  if (trimmed.length > MAX_CHAT_MESSAGE_LENGTH) {
    return {
      valid: false,
      trimmed,
      error: `Message must be ${MAX_CHAT_MESSAGE_LENGTH} characters or fewer.`,
    };
  }
  return { valid: true, trimmed };
}

export function sanitizeChatHistory(
  messages: ReadonlyArray<{ role: string; text: string }>
): SanitizedHistoryTurn[] {
  const cleaned: SanitizedHistoryTurn[] = [];
  for (const item of messages) {
    if (item.role !== 'user' && item.role !== 'model') continue;
    const text = typeof item.text === 'string' ? item.text.trim() : '';
    if (!text) continue;
    cleaned.push({
      role: item.role,
      text: text.slice(0, MAX_CHAT_MESSAGE_LENGTH),
    });
  }

  // Keep only the most recent window of turns so payloads stay lean
  const sliced = cleaned.slice(-MAX_HISTORY_TURNS);

  // Gemini multi-turn history should begin with a user turn when sent as prior history
  const firstUserIdx = sliced.findIndex((turn) => turn.role === 'user');
  if (firstUserIdx === -1) return [];
  return sliced.slice(firstUserIdx);
}

/**
 * Builds a compact, privacy-safe summary of Tailergram catalog pricing and live
 * order milestones (excluding customer phone numbers, emails, and street addresses).
 */
export function buildLiveContextSummary(
  orders: TailoringOrder[],
  categories: GarmentCategory[],
  activeRole: RegistrationRole | null
): string {
  const catalogLines = categories.map(
    (cat) =>
      `- ${cat.name} (${cat.audience}): ${formatINR(cat.stitchingPrice)} stitching, fabric add-on +${formatINR(cat.fabricAddonPrice)}, ${cat.turnaroundDays}-day turnaround`
  );

  const orderLines = orders.slice(0, 8).map((order) => {
    const stage = getStageMeta(order.currentStage);
    return `- Order #${order.id}: ${order.garmentName}${order.quantity > 1 ? ` x${order.quantity}` : ''}, Stage ${stage.stepNumber}/9 (${stage.label}), City: ${order.city}, Est. delivery: ${order.expectedDeliveryDate}`;
  });

  const roleNote = activeRole
    ? `Active registered profile role: ${activeRole}.`
    : 'No profile role currently selected.';

  return [
    roleNote,
    'Service hubs: Ghaziabad (Studio at D-189, Gali No. 3, Rahul Vihar-I), Noida & Delhi NCR. Doorstep pickup ₹45, delivery ₹45. Free 7-day fit alterations. Payment: UPI, Card, or Cash on Delivery.',
    'Garment catalogue:',
    ...catalogLines,
    'Live sample orders:',
    ...orderLines,
  ]
    .join('\n')
    .slice(0, 1900);
}

export function formatChatTimestamp(date: Date = new Date()): string {
  return date.toLocaleTimeString('en-IN', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
}
