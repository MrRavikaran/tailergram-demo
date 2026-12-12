import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

function createGeminiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '100kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'tailergram' });
  });

  app.post('/api/advisor', async (req, res) => {
    try {
      const mode = typeof req.body?.mode === 'string' ? req.body.mode : 'fit';
      const prompt = typeof req.body?.prompt === 'string' ? req.body.prompt.trim() : '';

      if (!prompt || prompt.length > 3000) {
        res.status(400).json({
          error: 'Please enter a clear question (between 1 and 3,000 characters).',
        });
        return;
      }

      const ai = createGeminiClient();
      if (!ai) {
        res.status(503).json({
          error:
            'The live consultation service is not connected to an API key yet. Add your Gemini API key in Settings > Secrets to enable Master Tailor Consultation.',
        });
        return;
      }

      const systemInstruction =
        mode === 'business'
          ? 'You are a senior tailoring marketplace operations consultant advising the founder of Tailergram (an online tailoring and doorstep pickup/delivery business in India). Give practical, structured, human-friendly advice in clear English covering city launch rollout, tailor onboarding quality control, pickup/delivery logistics, unit economics, and customer retention. Keep responses concise (under 280 words) with clear numbered action points.'
          : 'You are a seasoned Master Tailor at Tailergram with 25 years of bespoke Indian and Western tailoring experience. Help customers with exact measurement guidance, fabric pairing, fit adjustments (for shirts, trousers, suits, blouses, kurtas, sherwanis), and replicating favorite old garments. Speak warmly and practically like a helpful neighborhood master tailor in clear English. Keep responses concise (under 240 words) and easy to act on.';

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          systemInstruction,
          thinkingConfig: {
            thinkingLevel: ThinkingLevel.HIGH,
          },
        },
      });

      const answer = response.text?.trim();
      if (!answer) {
        res.status(502).json({
          error: 'No advice was returned. Please try phrasing your question again.',
        });
        return;
      }

      res.json({ answer });
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Unable to reach the tailoring consultation service.';
      console.error('Advisor endpoint error:', message);
      res.status(502).json({
        error:
          'Unable to complete your consultation right now. Please check your API key configuration in Settings > Secrets and try again.',
      });
    }
  });

  type ServerChatSession = {
    chat: ReturnType<GoogleGenAI['chats']['create']>;
    persona: 'concierge' | 'master_tailor';
    lastUsed: number;
  };
  const chatSessions = new Map<string, ServerChatSession>();
  const SESSION_TTL_MS = 30 * 60 * 1000;
  const MAX_SESSIONS = 200;

  const pruneChatSessions = () => {
    const now = Date.now();
    for (const [key, entry] of chatSessions.entries()) {
      if (now - entry.lastUsed > SESSION_TTL_MS) {
        chatSessions.delete(key);
      }
    }
    while (chatSessions.size > MAX_SESSIONS) {
      const oldestKey = chatSessions.keys().next().value;
      if (!oldestKey) break;
      chatSessions.delete(oldestKey);
    }
  };

  app.post('/api/chat', async (req, res) => {
    try {
      const rawMessage = typeof req.body?.message === 'string' ? req.body.message.trim() : '';
      const persona: 'concierge' | 'master_tailor' =
        req.body?.persona === 'master_tailor' ? 'master_tailor' : 'concierge';
      const sessionId =
        typeof req.body?.sessionId === 'string' && req.body.sessionId.trim().length > 0
          ? req.body.sessionId.trim().slice(0, 80)
          : `anon-${Date.now()}`;
      const resetSession = Boolean(req.body?.reset);
      const contextSummary =
        typeof req.body?.contextSummary === 'string'
          ? req.body.contextSummary.trim().slice(0, 2000)
          : '';
      const rawHistory = Array.isArray(req.body?.history) ? req.body.history : [];

      if (!rawMessage || rawMessage.length > 2000) {
        res.status(400).json({
          error: 'Please enter a message between 1 and 2,000 characters.',
        });
        return;
      }

      const ai = createGeminiClient();
      if (!ai) {
        res.status(503).json({
          error:
            'The Tailergram Assistant is not connected to a Gemini API key yet. Please configure your key in Settings > Secrets.',
        });
        return;
      }

      pruneChatSessions();
      const sessionKey = `${sessionId}:${persona}`;
      if (resetSession) {
        chatSessions.delete(sessionKey);
      }

      let session = chatSessions.get(sessionKey);
      if (!session) {
        const priorTranscriptLines = rawHistory
          .filter(
            (turn: unknown): turn is { role: 'user' | 'model'; text: string } =>
              typeof turn === 'object' &&
              turn !== null &&
              ((turn as { role?: unknown }).role === 'user' ||
                (turn as { role?: unknown }).role === 'model') &&
              typeof (turn as { text?: unknown }).text === 'string' &&
              (turn as { text: string }).text.trim().length > 0
          )
          .slice(-12)
          .map(
            (turn: { role: 'user' | 'model'; text: string }) =>
              `${turn.role === 'user' ? 'Customer' : 'Assistant'}: ${turn.text.trim().slice(0, 400)}`
          );

        const basePersonaInstruction =
          persona === 'master_tailor'
            ? 'You are Tailergram\'s Master Tailor Fit Stylist with 25 years of bespoke Indian and Western tailoring experience. Help customers choose fabrics, collar/neckline styles, exact body measurements, and fit adjustments for shirts, trousers, suits, blouses, kurtas, and sample garment replicas. Respond warmly and practically in clear English in 2–5 short sentences or concise bullet points.'
            : 'You are Tailergram\'s Atelier Concierge for an online bespoke tailoring and doorstep pickup/delivery marketplace ("Your Style, Our Stitch"). Help visitors with garment stitching prices, booking doorstep pickups, "Stitch Like Old Clothes" sample replication, live 9-stage order tracking, registering as a Customer, Delivery Person, or Tailor, and navigating the 4 portals. Be warm, concise, and practical in clear English (under 150 words unless asked for details). Never invent order statuses outside the provided live data.';

        const instructionParts = [basePersonaInstruction];
        if (contextSummary) {
          instructionParts.push(`Current Tailergram Live Reference:\n${contextSummary}`);
        }
        if (priorTranscriptLines.length > 0) {
          instructionParts.push(
            `Earlier conversation summary for continuity:\n${priorTranscriptLines.join('\n')}`
          );
        }

        const chat = ai.chats.create({
          model: 'gemini-4-hydrogen',
          config: {
            systemInstruction: instructionParts.join('\n\n'),
            thinkingConfig: {
              thinkingLevel: ThinkingLevel.LOW,
            },
          },
        });
        session = { chat, persona, lastUsed: Date.now() };
        chatSessions.set(sessionKey, session);
      }

      session.lastUsed = Date.now();

      const sendWithBackoff = async (activeSession: ServerChatSession) => {
        const backoffs = [500, 1200];
        let lastError: unknown;
        for (let attempt = 0; attempt <= backoffs.length; attempt++) {
          try {
            return await activeSession.chat.sendMessage({ message: rawMessage });
          } catch (err: unknown) {
            lastError = err;
            const errText = err instanceof Error ? err.message : String(err);
            const isNonRetryable =
              errText.includes('PERMISSION_DENIED') ||
              errText.includes('API_KEY_INVALID') ||
              errText.includes('INVALID_ARGUMENT') ||
              errText.includes('NOT_FOUND') ||
              errText.includes('400') ||
              errText.includes('401') ||
              errText.includes('403') ||
              errText.includes('404');
            if (isNonRetryable || attempt === backoffs.length) {
              throw err;
            }
            await new Promise((resolve) => setTimeout(resolve, backoffs[attempt]));
          }
        }
        throw lastError;
      };

      let response;
      try {
        response = await sendWithBackoff(session);
      } catch (err: unknown) {
        chatSessions.delete(sessionKey);
        throw err;
      }

      const reply = response.text?.trim();
      if (!reply) {
        res.status(502).json({
          error: 'No reply was generated. Please try rephrasing your question.',
        });
        return;
      }

      res.json({ reply, model: 'gemini-4-hydrogen' });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      console.error('Chat endpoint error:', message);

      if (message.includes('PERMISSION_DENIED') || message.includes('API_KEY_INVALID')) {
        res.status(403).json({
          error:
            'Your Gemini API key appears invalid or lacks permission. Please verify it in Settings > Secrets.',
        });
        return;
      }

      if (message.includes('RESOURCE_EXHAUSTED') || message.includes('429')) {
        res.status(429).json({
          error:
            'The assistant has hit its temporary rate limit. Please wait a moment and try again, or check your quota in Settings > Secrets.',
        });
        return;
      }

      res.status(502).json({
        error: 'Unable to reach the Tailergram Assistant right now. Please try again in a moment.',
      });
    }
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Tailergram server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Tailergram server:', err);
  process.exit(1);
});
