import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Message, Conversation, FileMessage } from './types';
import { streamChat, generateTitle } from './services/geminiService';
import { fileStorage } from './services/fileStorage';
import { onAuthStateChange, redirectToAuth } from './utils/auth';
import ChatPanel from './components/ChatPanel';
import SidePanel from './components/SidePanel';
import PanelToggleButton from './components/PanelToggleButton';
import InstallAppBanner from './components/InstallAppBanner';
import EarthIcon from './components/icons/EarthIcon';

const DEFAULT_INSTRUCTION = "You are a helpful and friendly AI assistant named EARTH. Provide clear and concise answers.";

type Theme = 'light' | 'dark';

const App: React.FC = () => {
  const [systemInstruction, setSystemInstruction] = useState<string>('');
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeChatId, setActiveChatId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved'>('idle');
  const [isInitialized, setIsInitialized] = useState<boolean>(false);
  const [isPanelVisible, setIsPanelVisible] = useState(false);
  const [attachedFiles, setAttachedFiles] = useState<FileMessage[]>([]);
  const hideTimeoutRef = useRef<number | null>(null);
  const [theme, setTheme] = useState<Theme>(() => {
    try {
      return (localStorage.getItem('earth-theme') as Theme) || 'light';
    } catch {
      return 'light';
    }
  });
  const [resetFilesTrigger, setResetFilesTrigger] = useState(0);

  // Theme management
  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    try {
      localStorage.setItem('earth-theme', theme);
    } catch (e) {
      console.error("Failed to save theme preference:", e);
    }
  }, [theme]);

  useEffect(() => {
    const { data: { subscription } } = onAuthStateChange(session => {
      if (!session) redirectToAuth();
    });
    return () => subscription.unsubscribe();
  }, []);

  const handleToggleTheme = useCallback(() => {
    setTheme(prevTheme => (prevTheme === 'light' ? 'dark' : 'light'));
  }, []);

  // Initialization from localStorage
  useEffect(() => {
    try {
      const savedInstruction = localStorage.getItem('earth-system-instruction');
      const savedConversations = localStorage.getItem('earth-conversations');
      const savedActiveChatId = localStorage.getItem('earth-active-chat-id');

      setSystemInstruction(savedInstruction || DEFAULT_INSTRUCTION);

      const parsedConversations: Conversation[] = savedConversations ? JSON.parse(savedConversations) : [];

      if (parsedConversations.length > 0) {
        setConversations(parsedConversations);
        setActiveChatId(savedActiveChatId || parsedConversations[0].id);
      } else {
        // Start with a fresh chat if no history
        const newId = Date.now().toString();
        const firstConversation: Conversation = { id: newId, title: 'New Chat', messages: [] };
        setConversations([firstConversation]);
        setActiveChatId(newId);
      }
    } catch (e) {
      console.error("Could not read from localStorage, initializing fresh state.", e);
      setSystemInstruction(DEFAULT_INSTRUCTION);
      const newId = Date.now().toString();
      const firstConversation: Conversation = { id: newId, title: 'New Chat', messages: [] };
      setConversations([firstConversation]);
      setActiveChatId(newId);
    }
    setIsInitialized(true);
  }, []);

  // Persist conversations to localStorage
  useEffect(() => {
    if (isInitialized) {
      try {
        localStorage.setItem('earth-conversations', JSON.stringify(conversations));
        if (activeChatId) {
          localStorage.setItem('earth-active-chat-id', activeChatId);
        }
      } catch (e) {
        console.error("Failed to save conversations to localStorage:", e);
      }
    }
  }, [conversations, activeChatId, isInitialized]);

  const handleNewChat = useCallback(() => {
    const newId = Date.now().toString();
    const newConversation: Conversation = { id: newId, title: 'New Chat', messages: [] };
    setConversations(prev => [newConversation, ...prev]);
    setActiveChatId(newId);
    setAttachedFiles([]); // Clear attached files for new chat
    setIsPanelVisible(false); // Close panel on new chat
  }, []);

  const handleSelectChat = useCallback(async (id: string) => {
    if (id !== activeChatId) {
      setActiveChatId(id);
      // Load files for the selected conversation
      try {
        const files = await fileStorage.getFilesByConversation(id);
        setAttachedFiles(files);
      } catch (error) {
        console.error('Error loading conversation files:', error);
        setAttachedFiles([]);
      }
    }
    setIsPanelVisible(false); // Close panel on selection
  }, [activeChatId]);

  const handleDeleteChat = useCallback(async (id: string) => {
    try {
      // Delete associated files first
      await fileStorage.deleteFilesByConversation(id);
      
      // Remove conversation from state
      setConversations(prev => prev.filter(c => c.id !== id));
      
      // If this was the active chat, switch to the first available chat or create a new one
      if (id === activeChatId) {
        const remainingConversations = conversations.filter(c => c.id !== id);
        if (remainingConversations.length > 0) {
          setActiveChatId(remainingConversations[0].id);
          const files = await fileStorage.getFilesByConversation(remainingConversations[0].id);
          setAttachedFiles(files);
        } else {
          handleNewChat();
        }
      }
    } catch (error) {
      console.error('Error deleting conversation:', error);
    }
  }, [activeChatId, conversations, handleNewChat]);

  const handleSaveSettings = useCallback((newInstruction: string) => {
    setSaveStatus('saving');
    try {
      localStorage.setItem('earth-system-instruction', newInstruction);
      setSystemInstruction(newInstruction);
      handleNewChat(); // Start a new chat for the new "brain"
      setSaveStatus('saved');
      setTimeout(() => setSaveStatus('idle'), 2500);
    } catch (e) {
      console.error("Failed to save to localStorage.");
      setSaveStatus('idle');
    }
  }, [handleNewChat]);
  
  const handleClearSettings = useCallback(() => {
    handleSaveSettings(DEFAULT_INSTRUCTION);
  }, [handleSaveSettings]);

  const updateConversationState = (updater: (prevConvs: Conversation[]) => Conversation[]) => {
    setConversations(updater);
  };

  const handleSendMessage = async (message: string, files?: FileMessage[]) => {
    if (isLoading || !activeChatId || !systemInstruction) return;
  
    const userMessage: Message = { 
      role: 'user', 
      content: message,
      files: files || []
    };
    
    const activeConv = conversations.find(c => c.id === activeChatId);
    const historyBeforeSend = activeConv?.messages || [];
    const isNewChat = historyBeforeSend.length === 0;

    // Optimistically update UI with user message
    updateConversationState(prev => 
      prev.map(c => c.id === activeChatId ? { ...c, messages: [...c.messages, userMessage] } : c)
    );
    setIsLoading(true);

    if (files && files.length > 0) {
      try {
        await Promise.all(
          files.map(file => fileStorage.saveFile({ ...file, conversationId: activeChatId }))
        );
        setAttachedFiles(prev => [...prev, ...files]);
      } catch (error) {
        console.error('Error saving files:', error);
      }
    }

    if (isNewChat) {
      generateTitle(message, files).then(title => {
        updateConversationState(prev =>
          prev.map(c => c.id === activeChatId ? { ...c, title } : c)
        );
      });
    }

    try {
      // For now, we'll include file content in the text message
      // In a full implementation, you'd use the proper Gemini API for files
      let fullMessage = message;
      
      if (files && files.length > 0) {
        files.forEach(file => {
          if (file.type.startsWith('image/')) {
            fullMessage += `\n[Image: ${file.name}]`;
          } else {
            fullMessage += `\n[File: ${file.name}]\n${file.content}\n`;
          }
        });
      }

      const stream = streamChat({
        systemInstruction,
        history: historyBeforeSend,
        message: fullMessage,
      });

      let fullResponse = '';
      updateConversationState(prev => 
        prev.map(c => c.id === activeChatId ? { ...c, messages: [...c.messages, { role: 'model', content: '' }] } : c)
      );

      for await (const chunk of stream) {
        fullResponse += chunk;
        updateConversationState(prev =>
          prev.map(c => {
            if (c.id === activeChatId) {
              const newMessages = [...c.messages];
              newMessages[newMessages.length - 1].content = fullResponse;
              return { ...c, messages: newMessages };
            }
            return c;
          })
        );
      }
    } catch (error) {
      console.error("Error sending message to Gemini:", error);
      const errorText = error instanceof Error ? error.message : 'An error occurred. The AI brain might be overloaded. Please try again.';
      const errorMessage: Message = { role: 'model', content: errorText };
      updateConversationState(prev =>
        prev.map(c => c.id === activeChatId ? { ...c, messages: [...c.messages, errorMessage] } : c)
      );
    } finally {
      setIsLoading(false);
      setResetFilesTrigger(t => t + 1);
    }
  };

  const handlePanelMouseEnter = () => {
    if (hideTimeoutRef.current) clearTimeout(hideTimeoutRef.current);
    setIsPanelVisible(true);
  };

  const handlePanelMouseLeave = () => {
    hideTimeoutRef.current = window.setTimeout(() => setIsPanelVisible(false), 300);
  };

  const activeMessages = conversations.find(c => c.id === activeChatId)?.messages || [];

  if (!isInitialized) {
      return (
        <div className="flex items-center justify-center h-screen bg-white dark:bg-gray-900">
          <div className="text-center flex flex-col items-center">
            <EarthIcon className="w-16 h-16 mb-4" />
            <h1 className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-pink-500 to-purple-500">EARTH</h1>
            <p className="mt-4 text-lg text-gray-600 dark:text-gray-300">Initializing AI Brain...</p>
          </div>
        </div>
      );
  }

  return (
    <div className="h-screen w-screen font-sans bg-white dark:bg-gray-900 text-gray-800 dark:text-gray-200 overflow-hidden">
      <ChatPanel
        messages={activeMessages}
        onSendMessage={handleSendMessage}
        isLoading={isLoading}
        attachedFiles={attachedFiles}
        onFileRemove={async (fileId: string) => {
          try {
            await fileStorage.deleteFile(fileId);
            setAttachedFiles(prev => prev.filter(f => f.id !== fileId));
          } catch (error) {
            console.error('Error removing file:', error);
          }
        }}
        resetFilesTrigger={resetFilesTrigger}
      />
      
      <div onMouseEnter={handlePanelMouseEnter} onMouseLeave={handlePanelMouseLeave}>
        {!isPanelVisible && <PanelToggleButton />}
        <SidePanel
          isVisible={isPanelVisible}
          initialInstruction={systemInstruction}
          onSave={handleSaveSettings}
          onClear={handleClearSettings}
          saveStatus={saveStatus}
          conversations={conversations}
          activeChatId={activeChatId}
          onNewChat={handleNewChat}
          onSelectChat={handleSelectChat}
          onDeleteChat={handleDeleteChat}
          theme={theme}
          onToggleTheme={handleToggleTheme}
        />
      </div>
      <InstallAppBanner />
    </div>
  );
};

export default App;
