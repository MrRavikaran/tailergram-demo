import { type FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import {
  Loader2,
  MessageSquare,
  RotateCcw,
  Scissors,
  Send,
  Sparkles,
  X,
} from 'lucide-react';
import type {
  GarmentCategory,
  RegistrationRole,
  TailoringOrder,
} from '../types/tailergram';
import {
  type ChatMessage,
  type ChatPersonaId,
  MAX_CHAT_MESSAGE_LENGTH,
  buildLiveContextSummary,
  formatChatTimestamp,
  sanitizeChatHistory,
  validateChatInput,
} from '../utils/chatHelpers';
import { BrandLogo } from './BrandLogo';

interface ConciergeChatbotProps {
  orders: TailoringOrder[];
  categories: GarmentCategory[];
  activeRole: RegistrationRole | null;
}

const PERSONA_CONFIG: Record<
  ChatPersonaId,
  {
    label: string;
    subtitle: string;
    welcome: string;
    suggestions: string[];
  }
> = {
  concierge: {
    label: 'Atelier Concierge',
    subtitle: 'Orders, pricing & doorstep pickup',
    welcome:
      'Welcome to Tailergram. Ask me about garment stitching prices, doorstep pickup & delivery, replicating a favorite old garment, or live status on orders like #TG1001.',
    suggestions: [
      'What is the status of order #TG1001?',
      'How does Stitch Like Old Clothes work?',
      'Share stitching prices for shirts and blouses',
    ],
  },
  master_tailor: {
    label: 'Master Tailor',
    subtitle: 'Measurements, fabrics & fit styling',
    welcome:
      'Namaste — I am your Tailergram Master Tailor stylist. Ask me how to take accurate chest or sleeve measurements, pick breathable fabrics for summer, or request fit adjustments.',
    suggestions: [
      'How do I measure sleeve length and chest accurately?',
      'Which fabric works best for a breathable summer kurta?',
      'What collar style suits a formal office shirt?',
    ],
  },
};

function createWelcomeMessage(persona: ChatPersonaId): ChatMessage {
  return {
    id: `welcome-${persona}-${Date.now()}`,
    role: 'model',
    text: PERSONA_CONFIG[persona].welcome,
    timestamp: formatChatTimestamp(),
  };
}

function renderInlineBold(text: string) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((segment, idx) => {
    if (segment.startsWith('**') && segment.endsWith('**') && segment.length > 4) {
      return (
        <strong key={idx} className="font-semibold">
          {segment.slice(2, -2)}
        </strong>
      );
    }
    return <span key={idx}>{segment}</span>;
  });
}

function renderFormattedText(text: string) {
  const lines = text.split('\n');
  return (
    <div className="space-y-1.5 break-words">
      {lines.map((line, index) => {
        const trimmed = line.trim();
        if (!trimmed) return <div key={index} className="h-1" />;
        const isBullet = /^[-*•]\s+/.test(trimmed);
        const content = isBullet ? trimmed.replace(/^[-*•]\s+/, '') : trimmed;

        if (isBullet) {
          return (
            <div key={index} className="flex items-start gap-2">
              <span
                className="mt-1.5 w-1 h-1 rounded-full bg-[#9A6B2F] shrink-0"
                aria-hidden="true"
              />
              <span>{renderInlineBold(content)}</span>
            </div>
          );
        }

        return <p key={index}>{renderInlineBold(content)}</p>;
      })}
    </div>
  );
}

export function ConciergeChatbot({
  orders,
  categories,
  activeRole,
}: ConciergeChatbotProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [persona, setPersona] = useState<ChatPersonaId>('concierge');
  const [sessionId, setSessionId] = useState<string>(
    () => `tg-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
  );
  const [messages, setMessages] = useState<ChatMessage[]>(() => [
    createWelcomeMessage('concierge'),
  ]);
  const [inputValue, setInputValue] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [lastFailedPrompt, setLastFailedPrompt] = useState<string | null>(null);

  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const liveContextSummary = useMemo(
    () => buildLiveContextSummary(orders, categories, activeRole),
    [orders, categories, activeRole]
  );

  const hasUserMessages = messages.some((m) => m.role === 'user');
  const activePersonaConfig = PERSONA_CONFIG[persona];

  useEffect(() => {
    if (!isOpen) return;
    const el = scrollContainerRef.current;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }, [isOpen, messages, isSending]);

  useEffect(() => {
    if (!isOpen) return;
    const timer = window.setTimeout(() => {
      inputRef.current?.focus();
    }, 60);
    return () => window.clearTimeout(timer);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen]);

  const handleSwitchPersona = (nextPersona: ChatPersonaId) => {
    if (nextPersona === persona || isSending) return;
    setPersona(nextPersona);
    setErrorMessage(null);
    setLastFailedPrompt(null);
    if (!hasUserMessages) {
      setMessages([createWelcomeMessage(nextPersona)]);
    } else {
      setMessages((prev) => [
        ...prev,
        {
          id: `switch-${nextPersona}-${Date.now()}`,
          role: 'model',
          text: `Switched to ${PERSONA_CONFIG[nextPersona].label}. ${PERSONA_CONFIG[nextPersona].welcome}`,
          timestamp: formatChatTimestamp(),
        },
      ]);
    }
  };

  const handleResetChat = () => {
    if (isSending) return;
    setErrorMessage(null);
    setLastFailedPrompt(null);
    setInputValue('');
    setSessionId(`tg-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`);
    setMessages([createWelcomeMessage(persona)]);
  };

  const sendMessage = async (rawText: string) => {
    const check = validateChatInput(rawText);
    if (!check.valid) {
      setErrorMessage(check.error ?? 'Please enter a valid message.');
      return;
    }

    const priorHistory = sanitizeChatHistory(messages);
    const userMessage: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      text: check.trimmed,
      timestamp: formatChatTimestamp(),
    };

    setErrorMessage(null);
    setLastFailedPrompt(null);
    setInputValue('');
    setMessages((prev) => [...prev, userMessage]);
    setIsSending(true);

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: check.trimmed,
          persona,
          sessionId,
          history: priorHistory,
          contextSummary: liveContextSummary,
        }),
      });

      const data = (await response.json().catch(() => ({}))) as {
        reply?: string;
        error?: string;
      };

      if (!response.ok || !data.reply) {
        throw new Error(
          data.error ||
            'Unable to reach the Tailergram Assistant right now. Please try again.'
        );
      }

      const replyMessage: ChatMessage = {
        id: `model-${Date.now()}`,
        role: 'model',
        text: data.reply,
        timestamp: formatChatTimestamp(),
      };
      setMessages((prev) => [...prev, replyMessage]);
    } catch (err: unknown) {
      const errText =
        err instanceof Error
          ? err.message
          : 'Unable to reach the Tailergram Assistant right now.';
      setErrorMessage(errText);
      setLastFailedPrompt(check.trimmed);
    } finally {
      setIsSending(false);
    }
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (isSending) return;
    void sendMessage(inputValue);
  };

  return (
    <div className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-50 no-print">
      {isOpen ? (
        <section
          role="dialog"
          aria-label="Tailergram Concierge Chatbot"
          data-testid="chatbot-panel"
          className="w-[calc(100vw-2rem)] sm:w-[396px] h-[min(560px,calc(100vh-5rem))] flex flex-col bg-[#FAF9F7] border border-[#D8D1C5] rounded-2xl shadow-[0_24px_60px_-20px_rgba(17,42,38,0.45)] overflow-hidden"
        >
          {/* Header */}
          <div className="px-4 py-3.5 bg-[#16423C] text-[#FAF9F7] flex items-center justify-between gap-3 shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <BrandLogo variant="light" size="sm" iconOnly />
              <div className="min-w-0">
                <h2 className="font-editorial text-base font-semibold leading-tight truncate">
                  {activePersonaConfig.label}
                </h2>
                <p className="text-[11px] text-[#C8DBD5] truncate">
                  {activePersonaConfig.subtitle}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={handleResetChat}
                disabled={isSending}
                aria-label="Reset chat conversation"
                title="Start new conversation"
                className="p-1.5 text-[#D8E5E1] hover:text-white hover:bg-[#10322D] rounded-md transition-colors disabled:opacity-50 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                data-testid="chatbot-close-btn"
                onClick={() => setIsOpen(false)}
                aria-label="Close Tailergram Assistant"
                className="p-1.5 text-[#D8E5E1] hover:text-white hover:bg-[#10322D] rounded-md transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Role Switcher */}
          <div className="px-3 py-2 bg-[#112A26] border-b border-[#244D46] grid grid-cols-2 gap-1.5 shrink-0">
            <button
              type="button"
              data-testid="chatbot-persona-concierge"
              aria-pressed={persona === 'concierge'}
              onClick={() => handleSwitchPersona('concierge')}
              className={`px-2.5 py-1.5 rounded-md text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                persona === 'concierge'
                  ? 'bg-[#E2BC82] text-[#112A26] font-semibold'
                  : 'text-[#D4E1DD] hover:bg-[#1A3E38]'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              Concierge
            </button>
            <button
              type="button"
              data-testid="chatbot-persona-tailor"
              aria-pressed={persona === 'master_tailor'}
              onClick={() => handleSwitchPersona('master_tailor')}
              className={`px-2.5 py-1.5 rounded-md text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                persona === 'master_tailor'
                  ? 'bg-[#E2BC82] text-[#112A26] font-semibold'
                  : 'text-[#D4E1DD] hover:bg-[#1A3E38]'
              }`}
            >
              <Scissors className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              Master Tailor
            </button>
          </div>

          {/* Scrollable Message Thread */}
          <div
            ref={scrollContainerRef}
            data-testid="chatbot-messages"
            className="flex-1 overflow-y-auto px-4 py-4 space-y-3.5"
          >
            {messages.map((msg) => {
              const isUser = msg.role === 'user';
              return (
                <div
                  key={msg.id}
                  data-testid={`chat-msg-${msg.role}`}
                  className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
                >
                  <div
                    className={`max-w-[86%] px-3.5 py-2.5 text-[13px] leading-relaxed ${
                      isUser
                        ? 'bg-[#16423C] text-[#FAF9F7] rounded-xl rounded-br-sm'
                        : 'bg-white border border-[#E4E0D8] text-[#171614] rounded-xl rounded-bl-sm shadow-[0_2px_10px_-6px_rgba(23,22,20,0.16)]'
                    }`}
                  >
                    {renderFormattedText(msg.text)}
                  </div>
                  <span className="mt-1 px-1 text-[10px] font-mono text-[#5E5A52] tabular-nums">
                    {isUser ? 'You' : activePersonaConfig.label} · {msg.timestamp}
                  </span>
                </div>
              );
            })}

            {/* Quick Starter Prompts on Fresh Thread */}
            {!hasUserMessages && !isSending && (
              <div className="pt-1 space-y-1.5">
                <p className="text-[11px] font-medium text-[#5E5A52]">
                  Suggested questions
                </p>
                <div className="flex flex-col gap-1.5">
                  {activePersonaConfig.suggestions.map((suggestion) => (
                    <button
                      key={suggestion}
                      type="button"
                      onClick={() => void sendMessage(suggestion)}
                      className="text-left px-3 py-2 text-xs text-[#171614] bg-white border border-[#E4E0D8] hover:border-[#16423C] hover:text-[#16423C] rounded-lg transition-colors cursor-pointer"
                    >
                      {suggestion}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Loading Indicator */}
            {isSending && (
              <div
                data-testid="chatbot-loading"
                className="flex items-start"
                aria-live="polite"
              >
                <div className="inline-flex items-center gap-2 px-3.5 py-2.5 text-xs text-[#5E5A52] bg-white border border-[#E4E0D8] rounded-xl rounded-bl-sm">
                  <Loader2
                    className="w-3.5 h-3.5 animate-spin text-[#16423C]"
                    aria-hidden="true"
                  />
                  <span>Tailoring your reply...</span>
                </div>
              </div>
            )}

            {/* Inline Error State */}
            {errorMessage && (
              <div
                role="alert"
                data-testid="chatbot-error"
                className="p-3 rounded-lg border border-red-200 bg-red-50 text-xs text-red-800 space-y-2"
              >
                <p>{errorMessage}</p>
                {lastFailedPrompt && !isSending && (
                  <button
                    type="button"
                    onClick={() => void sendMessage(lastFailedPrompt)}
                    className="font-medium text-red-900 underline underline-offset-2 cursor-pointer"
                  >
                    Retry last message
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Message Composer */}
          <form
            onSubmit={handleSubmit}
            className="p-3 bg-white border-t border-[#E4E0D8] flex items-center gap-2 shrink-0"
          >
            <input
              ref={inputRef}
              type="text"
              data-testid="chatbot-input"
              aria-label="Ask Tailergram Assistant"
              maxLength={MAX_CHAT_MESSAGE_LENGTH}
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              disabled={isSending}
              placeholder={
                persona === 'master_tailor'
                  ? 'Ask about measurements, fabrics, or fit...'
                  : 'Ask about orders, prices, or pickup...'
              }
              className="flex-1 min-w-0 px-3 py-2.5 text-sm text-[#171614] bg-[#FAF9F7] border border-[#E4E0D8] focus:border-[#16423C] focus:bg-white focus:outline-none rounded-lg placeholder:text-[#5E5A52]/75 disabled:opacity-60"
            />
            <button
              type="submit"
              data-testid="chatbot-send-btn"
              disabled={isSending || !inputValue.trim()}
              aria-label="Send message"
              className="inline-flex items-center justify-center w-10 h-10 rounded-lg bg-[#16423C] hover:bg-[#10322D] text-[#FAF9F7] disabled:opacity-45 transition-colors shrink-0 cursor-pointer"
            >
              <Send className="w-4 h-4" aria-hidden="true" />
            </button>
          </form>
        </section>
      ) : (
        <button
          type="button"
          data-testid="chatbot-toggle-btn"
          onClick={() => setIsOpen(true)}
          aria-label="Open Tailergram Concierge Chat"
          className="inline-flex items-center gap-2.5 px-4 py-3 rounded-xl bg-[#16423C] hover:bg-[#10322D] text-[#FAF9F7] border border-[#2B6159] shadow-[0_14px_34px_-10px_rgba(17,42,38,0.55)] hover:shadow-[0_18px_38px_-10px_rgba(17,42,38,0.65)] transition-all cursor-pointer"
        >
          <span className="w-7 h-7 rounded-lg bg-[#10322D] border border-[#356C63] flex items-center justify-center text-[#E2BC82] shrink-0">
            <MessageSquare className="w-4 h-4" aria-hidden="true" />
          </span>
          <span className="text-left leading-tight">
            <span className="block text-xs font-semibold text-[#FAF9F7] whitespace-nowrap">
              Tailergram Chat
            </span>
            <span className="hidden sm:block text-[10px] text-[#C8DBD5] whitespace-nowrap">
              Ask Concierge or Tailor
            </span>
          </span>
        </button>
      )}
    </div>
  );
}
