# EARTH: AI Brain Studio

## What Is EARTH?

EARTH is a personal chat app where **you** decide how the AI behaves. Most chatbots come with a fixed personality. EARTH is different — you write the rules, tone, and character, and the AI follows them in every reply.

Think of it as crafting your own conversation partner: a patient tutor, a creative writing coach, a no-nonsense analyst, or anything else you can describe in words.

---

## What Can You Do?

### Shape the AI's Personality

In the side panel, you can write instructions that tell EARTH who to be and how to respond. For example:

- *"You are a calm study buddy who explains things simply and asks follow-up questions."*
- *"You are a sharp editor. Be direct, fix grammar, and suggest clearer wording."*

When you save your instructions, EARTH starts a fresh chat so the new personality takes effect right away. You can always reset to the default friendly assistant if you want to start over.

### Chat Naturally

Type a message at the bottom of the screen and press Enter to send. EARTH replies in real time — you see the response appear word by word, like a live conversation.

Replies support rich formatting: headings, bullet lists, and code blocks, so answers stay easy to read.

### Keep Multiple Conversations

You are not limited to one chat. Start new conversations anytime, switch between past ones, and delete chats you no longer need. Each conversation gets an automatic title based on what you talked about first.

### Share Files in a Chat

Attach files to give EARTH more context — notes, code, images, and more. Supported uploads include:

- Text and notes (`.txt`, `.md`)
- Data files (`.json`, `.csv`)
- Code files (`.js`, `.ts`, `.html`, `.css`, and similar)
- Images (JPEG, PNG, WebP, SVG, GIF)
- Documents (PDF, Word)

Each file can be up to 10 MB. You can attach up to 50 files per conversation.

### Pick Your Look

Switch between light and dark mode from the side panel. Your choice is remembered the next time you open the app.

### Your Data Stays on Your Device

Conversations, settings, and uploaded files are saved locally in your browser. Nothing is stored on a separate EARTH server — your chats live on your machine until you clear them or delete a conversation.

---

## How to Use EARTH

### First Time Setup

1. Install [Node.js](https://nodejs.org/) if you do not already have it.
2. Open a terminal in the project folder and run:
   ```bash
   npm install
   ```
3. Add your Google AI API key to a file named `.env.local` in the project folder:
   ```
   GEMINI_API_KEY=your_api_key_here
   ```
   You can get a key from [Google AI Studio](https://aistudio.google.com/).
4. Start the app:
   ```bash
   npm run dev
   ```
5. Open the link shown in the terminal in your browser.

### Open the Settings Panel

Move your mouse to the **button in the top-left corner** of the screen. The side panel slides open with your AI Brain settings, chat history, and theme options.

### Set Your AI Brain

1. Open the side panel.
2. Write your instructions in the **System Instruction** box — describe how EARTH should think, speak, and behave.
3. Click **Apply Brain** to save and begin a new chat with that personality.
4. Click **Reset** to go back to the default assistant.

### Send a Message

1. Type in the input bar at the bottom.
2. Press **Enter** to send. Hold **Shift** and press **Enter** if you want a new line without sending.
3. Click the attachment button next to the input to add files before sending.
4. Wait for EARTH to finish replying before sending the next message.

### Manage Your Chats

- **New Chat** — Start a blank conversation.
- **Chat History** — Click any past chat to open it again.
- **Delete** — Hover over a chat in the list and click the trash icon to remove it.

---

## Tips for Writing Good Instructions

- **Be specific.** "You are a helpful coding mentor who uses Python examples" works better than "You are smart."
- **Set the tone.** Tell EARTH if you want formal, casual, brief, or detailed answers.
- **Add boundaries.** You can say what to avoid: "Do not give medical advice" or "Keep answers under three paragraphs."
- **Give a role.** Job titles or personas help: teacher, coach, critic, brainstorming partner.
- **Experiment.** Try different instructions and start a new chat each time you make a big change.

---

## Things to Know

- **Internet required.** EARTH needs an internet connection to generate replies.
- **API key needed.** The app will not work until you add a valid Gemini API key during setup.
- **Browser storage.** If you clear your browser data, your saved chats and settings may be lost.
- **PDF and Word files.** These can be attached, but their full contents may not always be read in detail — text and code files work best for now.
- **One brain at a time.** The same personality applies to all chats until you change it and apply a new one.

---

## Who Is EARTH For?

EARTH is for anyone who wants a chat assistant that fits *their* needs instead of a one-size-fits-all bot:

- Students who want a tutor with a specific teaching style
- Writers looking for a feedback partner with a defined voice
- Developers who want a coding helper with set conventions
- Anyone curious about shaping how an AI converses

---

## Default Personality

Out of the box, EARTH is configured as:

> *"You are a helpful and friendly AI assistant named EARTH. Provide clear and concise answers."*

You can change this at any time from the side panel.

---

## Need Technical Details?

For developers — project structure, how the app is built, storage internals, API integration, and system diagrams — see [architecture.md](./architecture.md).

For the production roadmap and phased launch plan — see [PRODUCTION.md](./PRODUCTION.md).
