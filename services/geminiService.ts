import { Message, FileMessage } from '../types';
import { getAuthHeaders } from '../utils/auth';

export interface StreamChatParams {
  systemInstruction: string;
  history: Message[];
  message: string;
}

async function* readNdjsonStream(response: Response): AsyncGenerator<{ text?: string; error?: string; done?: boolean }> {
  const reader = response.body?.getReader();
  if (!reader) throw new Error('No response stream available.');

  const decoder = new TextDecoder();
  let buffer = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split('\n');
    buffer = lines.pop() || '';

    for (const line of lines) {
      if (!line.trim()) continue;
      yield JSON.parse(line);
    }
  }

  if (buffer.trim()) {
    yield JSON.parse(buffer);
  }
}

export async function* streamChat({ systemInstruction, history, message }: StreamChatParams): AsyncGenerator<string> {
  const headers = await getAuthHeaders();

  const response = await fetch('/api/chat', {
    method: 'POST',
    headers,
    body: JSON.stringify({ systemInstruction, history, message }),
  });

  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    throw new Error(err.error || 'Failed to reach the AI service.');
  }

  for await (const chunk of readNdjsonStream(response)) {
    if (chunk.error) throw new Error(chunk.error);
    if (chunk.text) yield chunk.text;
  }
}

export async function generateTitle(prompt: string, files?: FileMessage[]): Promise<string> {
  try {
    const headers = await getAuthHeaders();

    const response = await fetch('/api/title', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        prompt,
        fileNames: files?.map(f => f.name),
      }),
    });

    const data = await response.json();
    if (!response.ok) {
      console.error('Title generation failed:', data.error);
      return data.title || 'Untitled Chat';
    }

    return data.title || 'Untitled Chat';
  } catch (error) {
    console.error('Error generating title:', error);
    return 'Untitled Chat';
  }
}
