# Mogus AI

Your all-in-one AI creative assistant — built for creators, script writers, and content makers.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 8080)
- `pnpm --filter @workspace/mobile run dev` — run the Expo mobile app
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas
- Required env: `AI_INTEGRATIONS_OPENAI_BASE_URL`, `AI_INTEGRATIONS_OPENAI_API_KEY` (auto-set by Replit)
- Required env: `AI_INTEGRATIONS_ANTHROPIC_BASE_URL`, `AI_INTEGRATIONS_ANTHROPIC_API_KEY` (auto-set by Replit)

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- API: Express 5
- DB: PostgreSQL + Drizzle ORM
- Mobile: Expo / React Native (SDK 54)
- AI: OpenAI (gpt-5.4) + Anthropic (claude-sonnet-4-6) via Replit AI Integrations
- Build: esbuild (CJS bundle)

## Where things live

- Mobile app: `artifacts/mobile/`
  - Screens: `app/(tabs)/home.tsx` (chat), `tools.tsx`, `news.tsx`, `settings.tsx`
  - Context: `context/AuthContext.tsx`, `context/AIContext.tsx`, `context/VoiceContext.tsx`
  - Components: `components/` (ModelPicker, MessageBubble, VoiceButton, ToolCard, SessionTabs)
- API Server: `artifacts/api-server/`
  - Chat routes: `src/routes/chat.ts` (OpenAI, Anthropic, transcribe, news)
- AI integrations: `lib/integrations-openai-ai-server/`, `lib/integrations-anthropic-ai/`

## Product

Mogus AI is a mobile AI hub that brings together ChatGPT, Claude, Gemini, Kling AI, Grok, Perplexity, and Emergent AI in one app. Built-in chat uses OpenAI (ChatGPT) and Anthropic (Claude). External tools open in browser.

Key features:
- Multi-model AI chat with streaming responses
- Multiple simultaneous chat sessions (tabs)
- Voice input (hold microphone button to record, auto-transcribed)
- "Full Voice Control" toggle — "Hi Mogus" wake phrase
- Daily AI/tech news feed (refreshes via OpenAI)
- Google, Facebook, and Email sign-in
- Dark theme throughout

## User preferences

- App name: Mogus AI
- Dark purple theme (#7C3AED primary)
- Creator-focused audience

## Gotchas

- expo-av is deprecated in SDK 54+; use expo-audio in future migrations
- Voice recording only works on native (iOS/Android), not web
- News endpoint uses OpenAI to generate AI news summaries (no external news API key needed)
- Auth is stored locally in AsyncStorage (no backend auth)

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
