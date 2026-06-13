# EARTH: AI Brain Studio — System Architecture

Technical reference for developers working on or extending this project. For a user-facing overview, see [documentation.md](./documentation.md).

---

## Architecture Overview

EARTH is a **client-only, single-page application (SPA)** with no backend server. All UI rendering, state management, file processing, and AI communication happen in the browser. Persistence uses two browser storage mechanisms: **localStorage** for lightweight JSON state and **IndexedDB** for binary and large file data.

```
┌─────────────────────────────────────────────────────────────────────┐
│                         Browser (Client)                            │
│                                                                     │
│  ┌──────────────┐    ┌──────────────┐    ┌──────────────────────┐  │
│  │   React UI   │───▶│  App State   │───▶│  Browser Storage     │  │
│  │  Components  │◀───│  (App.tsx)   │◀───│  localStorage        │  │
│  └──────────────┘    └──────┬───────┘    │  IndexedDB           │  │
│                             │            └──────────────────────┘  │
│              ┌──────────────┼──────────────┐                        │
│              ▼              ▼              ▼                        │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐              │
│  │ geminiService│  │ fileStorage  │  │ fileProcessor│              │
│  │   (AI API)   │  │  (IndexedDB) │  │  (File I/O)  │              │
│  └──────┬───────┘  └──────────────┘  └──────────────┘              │
│         │                                                           │
└─────────┼───────────────────────────────────────────────────────────┘
          │ HTTPS
          ▼
┌─────────────────────┐
│  Google Gemini API  │
│  (Cloud Service)    │
└─────────────────────┘
```

---

## Tech Stack

| Layer | Technology |
|-------|------------|
| UI Framework | React 19 |
| Language | TypeScript |
| Build Tool | Vite 6 |
| Styling | Tailwind CSS (CDN) |
| AI Provider | Google Gemini (`@google/genai`) |
| Markdown Rendering | `react-markdown` |
| Client Storage | localStorage + IndexedDB |

---

## Project Structure

```
EARTH APP/
├── App.tsx                 # Root component; state orchestration
├── index.tsx               # React entry point
├── index.html              # HTML shell + Tailwind config
├── types.ts                # Shared TypeScript interfaces
├── components/
│   ├── ChatPanel.tsx       # Main chat UI (messages, input, files)
│   ├── SidePanel.tsx       # Brain settings + chat history
│   ├── FileUploadButton.tsx
│   ├── FilePreview.tsx
│   ├── PanelToggleButton.tsx
│   ├── SettingsPanel.tsx   # Standalone settings (legacy/unused in main flow)
│   ├── ThemeToggleButton.tsx
│   └── icons/              # SVG icon components
├── services/
│   ├── geminiService.ts    # Gemini API integration
│   └── fileStorage.ts      # IndexedDB file persistence
└── utils/
    └── fileProcessor.ts    # File validation, parsing, and conversion
```

---

## Development Setup

### Prerequisites
- Node.js (LTS recommended)
- A [Google AI Studio](https://aistudio.google.com/) API key

### Local Development

```bash
npm install
```

Create `.env.local` in the project root:

```
GEMINI_API_KEY=your_api_key_here
```

```bash
npm run dev      # Development server (typically http://localhost:5173)
npm run build    # Production bundle
npm run preview  # Preview production build
```

### Environment Variables

| Variable | Description |
|----------|-------------|
| `GEMINI_API_KEY` | Google Gemini API key. Injected at build time via Vite as `process.env.API_KEY`. |

---

## Layered Architecture

### 1. Presentation Layer (`components/`)

React functional components render UI and capture user input. They are largely **stateless** and receive data and callbacks from `App.tsx`.

| Component | Responsibility |
|-----------|----------------|
| `App.tsx` | Root orchestrator; owns all application state and business logic |
| `ChatPanel` | Message list, Markdown rendering, input bar, file upload/preview |
| `SidePanel` | System instruction editor, chat history list, theme toggle |
| `FileUploadButton` | Triggers file picker and passes selected files upward |
| `FilePreview` | Displays attached file metadata and remove actions |
| `PanelToggleButton` | Hover target to reveal the side panel |
| `ThemeToggleButton` | Light/dark mode switch |
| `icons/*` | Reusable SVG icon components |

**Design pattern:** Unidirectional data flow — child components call parent callbacks (`onSendMessage`, `onSave`, `onSelectChat`, etc.) rather than mutating shared state directly.

### 2. Service Layer (`services/`)

Encapsulates external integrations and storage I/O.

#### `geminiService.ts`
- Initializes `GoogleGenAI` with the API key from `process.env.API_KEY`.
- **`createChat(systemInstruction, history)`** — Creates a Gemini `Chat` session with:
  - Model: `gemini-2.5-flash-preview-04-17`
  - System instruction (the AI Brain)
  - Formatted conversation history (text + inline image data for past messages)
- **`generateTitle(prompt, files?)`** — Calls `generateContent` to produce a short conversation title from the first user message.

#### `fileStorage.ts`
- Singleton `FileStorageService` backed by IndexedDB (`EarthAppFileStorage` database, `files` object store).
- Indexes: `conversationId`, `uploadDate`.
- Enforces storage quotas and auto-cleanup of files older than 24 hours when limits are exceeded.
- Public API: `saveFile`, `getFile`, `getFilesByConversation`, `deleteFile`, `deleteFilesByConversation`, `getStorageInfo`.

### 3. Utility Layer (`utils/`)

#### `fileProcessor.ts`
- Validates file type and size before upload.
- Categorizes files: `text`, `code`, `image`, `document`, `unsupported`.
- Extracts content:
  - Text/code → `FileReader.readAsText`
  - Images → `FileReader.readAsDataURL` (base64)
  - Documents → placeholder text (extensible for pdf.js / mammoth.js)
- Returns a `FileMessage` object ready for storage and prompt injection.

### 4. Data Model Layer (`types.ts`)

```typescript
Message       { role: 'user' | 'model', content: string, files?: FileMessage[] }
Conversation  { id: string, title: string, messages: Message[] }
FileMessage   { id, name, type, size, content, uploadDate, conversationId? }
FileMetadata  { id, name, type, size, uploadDate, conversationId? }
```

---

## State Management

All global state lives in `App.tsx` using React hooks:

| State | Type | Persistence |
|-------|------|-------------|
| `systemInstruction` | `string` | localStorage (`earth-system-instruction`) |
| `conversations` | `Conversation[]` | localStorage (`earth-conversations`) |
| `activeChatId` | `string \| null` | localStorage (`earth-active-chat-id`) |
| `chat` | `Chat \| null` | Ephemeral (recreated on instruction/chat switch) |
| `isLoading` | `boolean` | Ephemeral |
| `saveStatus` | `'idle' \| 'saving' \| 'saved'` | Ephemeral |
| `isPanelVisible` | `boolean` | Ephemeral |
| `attachedFiles` | `FileMessage[]` | IndexedDB (loaded per conversation) |
| `theme` | `'light' \| 'dark'` | localStorage (`earth-theme`) |

**Initialization flow:**
1. On mount, read persisted values from localStorage.
2. If no conversations exist, create a default "New Chat".
3. Set `isInitialized = true`, triggering downstream effects.

**Chat instance lifecycle:**
Whenever `systemInstruction`, `activeChatId`, or `conversations` change (after init), a new Gemini `Chat` object is created with the active conversation's full message history.

---

## Data Flow Diagrams

### Message Send Flow

```
User types message + optional files
        │
        ▼
ChatPanel.handleSend()
        │
        ▼
App.handleSendMessage()
        │
        ├──▶ Save files to IndexedDB (fileStorage.saveFile)
        ├──▶ Optimistic UI update (append user message)
        ├──▶ If first message → generateTitle() async
        │
        ▼
Build fullMessage (text + file content appended)
        │
        ▼
chat.sendMessageStream({ message: fullMessage })
        │
        ▼
Stream chunks → update last model message in state
        │
        ▼
useEffect persists updated conversations → localStorage
```

### Brain Settings Apply Flow

```
User edits system instruction in SidePanel
        │
        ▼
Click "Apply Brain"
        │
        ▼
App.handleSaveSettings(newInstruction)
        │
        ├──▶ Save to localStorage
        ├──▶ Update systemInstruction state
        ├──▶ handleNewChat() → fresh conversation
        └──▶ New Chat instance created with updated instruction
```

### Conversation Switch Flow

```
User selects conversation in SidePanel
        │
        ▼
App.handleSelectChat(id)
        │
        ├──▶ setActiveChatId(id)
        ├──▶ fileStorage.getFilesByConversation(id) → setAttachedFiles
        └──▶ useEffect recreates Chat with selected history
```

---

## Storage Architecture

```
┌─────────────────────────────────────────────────────────┐
│                    localStorage                          │
├─────────────────────────────────────────────────────────┤
│  earth-system-instruction  →  AI Brain prompt string    │
│  earth-conversations       →  JSON Conversation[]       │
│  earth-active-chat-id      →  Current conversation ID   │
│  earth-theme               →  "light" | "dark"          │
└─────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────┐
│              IndexedDB: EarthAppFileStorage              │
├─────────────────────────────────────────────────────────┤
│  Object Store: files                                     │
│    keyPath: id                                           │
│    indexes: conversationId, uploadDate                   │
│                                                          │
│  Each record: FileMessage (includes base64/text content) │
└─────────────────────────────────────────────────────────┘
```

**Why two stores?**
- localStorage is simple and synchronous for small JSON payloads (conversations, settings).
- IndexedDB handles larger binary data (images, file contents) with indexed queries and transactional writes.

### Storage Limits

| Resource | Limit |
|----------|-------|
| Max file size | 10 MB |
| Max total storage | 100 MB |
| Max files per conversation | 50 |
| Auto-cleanup | Files older than 24 hours may be removed when storage is full |

---

## AI Integration

**Default model:** `gemini-2.5-flash-preview-04-17` (chat and title generation).

```
┌──────────────────────────────────────────────────────────┐
│                     geminiService                         │
│                                                          │
│  GoogleGenAI({ apiKey })                                 │
│       │                                                  │
│       ├── ai.chats.create({                              │
│       │     model,                                       │
│       │     config: { systemInstruction },               │
│       │     history: formattedHistory                    │
│       │   })  →  Chat instance                           │
│       │                                                  │
│       └── ai.models.generateContent({                    │
│             model,                                       │
│             contents: titlePrompt                        │
│           })  →  Conversation title                      │
└──────────────────────────────────────────────────────────┘
```

**History formatting:** Each `Message` is converted to Gemini `Content` with `parts`:
- Always includes a `{ text }` part for the message content.
- For attached images in history: adds `{ inlineData: { mimeType, data } }` parts.
- For text/code files in history: appends file content as additional text parts.

**Streaming:** `chat.sendMessageStream()` returns an async iterable; each chunk's `.text` is appended to the in-progress model message in React state.

**Live send path note:** During streaming, file content is appended as plain text in `App.handleSendMessage`. History reconstruction in `createChat` uses proper inline image data for past messages.

---

## Build & Runtime

```
┌─────────────┐     ┌─────────────┐     ┌─────────────────┐
│  .env.local │────▶│  Vite Build │────▶│  Static Bundle  │
│ GEMINI_API_ │     │  (define    │     │  (HTML/JS/CSS)  │
│    KEY      │     │  process.   │     └────────┬────────┘
└─────────────┘     │  env.API_   │              │
                    │  KEY)       │              ▼
                    └─────────────┘     Browser serves SPA
```

- **Vite** bundles TypeScript/React into ES modules.
- `GEMINI_API_KEY` is injected at build time via `vite.config.ts` `define` block.
- **Tailwind CSS** is loaded from CDN in `index.html` with `darkMode: 'class'`.
- An import map in `index.html` supports AI Studio deployment; local dev uses npm packages via Vite.

---

## Component Interaction

```
                    ┌─────────────────┐
                    │     App.tsx     │
                    │  (State Owner)  │
                    └────────┬────────┘
                             │
           ┌─────────────────┼─────────────────┐
           │                 │                 │
           ▼                 ▼                 ▼
   ┌──────────────┐  ┌──────────────┐  ┌──────────────┐
   │  ChatPanel   │  │  SidePanel   │  │ PanelToggle  │
   │              │  │              │  │   Button     │
   │ ┌──────────┐ │  │ ┌──────────┐ │  └──────────────┘
   │ │ChatMessage│ │  │ │ThemeToggl│ │
   │ └──────────┘ │  │ └──────────┘ │
   │ ┌──────────┐ │  └──────────────┘
   │ │FileUpload│ │
   │ │FilePreview│ │
   │ └──────────┘ │
   └──────────────┘
```

---

## Dependency Graph

```
index.tsx
  └── App.tsx
        ├── ChatPanel
        │     ├── FileUploadButton → fileProcessor
        │     ├── FilePreview
        │     └── react-markdown
        ├── SidePanel
        │     └── ThemeToggleButton
        ├── PanelToggleButton
        ├── geminiService → @google/genai
        └── fileStorage → IndexedDB API

vite.config.ts → loads GEMINI_API_KEY from .env.local
```

---

## Security Considerations

| Concern | Current Approach | Recommendation for Production |
|---------|------------------|-------------------------------|
| API key exposure | Key embedded in client bundle via Vite `define` | Proxy requests through a backend; never expose keys client-side |
| Data privacy | All data stored locally in the user's browser | Conversations leave the device only via Gemini API calls |
| File uploads | Client-side validation only | Add server-side scanning if a backend is introduced |
| XSS | React escapes by default; Markdown rendered via `react-markdown` | Audit Markdown component config for unsafe HTML |

---

## Known Limitations

- **No backend server** — all data and API calls originate from the browser; the API key is bundled at build time (suitable for local/personal use, not production without a proxy).
- **Document parsing** — PDF and Word files receive placeholder text rather than full content extraction (would require pdf.js or mammoth.js).
- **Streaming file context** — live sends append file content as plain text; native multimodal parts are partially implemented in history formatting only.

---

## Extension Points

1. **Backend proxy** — Move Gemini calls to a serverless function to protect the API key.
2. **Rich document parsing** — Integrate pdf.js and mammoth.js in `fileProcessor.ts`.
3. **Native multimodal API** — Send files as proper Gemini `inlineData` parts in the live send path.
4. **State management library** — Replace prop drilling with Zustand or Redux if complexity grows.
5. **Cloud sync** — Add optional account-based conversation backup via a REST API.
6. **Plugin system** — Allow custom tools/functions via Gemini function calling.

---

## Summary

EARTH follows a **monolithic client architecture** with clear separation between UI components, AI services, file utilities, and browser storage. `App.tsx` acts as the central controller, coordinating user actions, persistence, and Gemini API interactions. The design prioritizes simplicity, local-first storage, and a customizable AI experience without server infrastructure.
