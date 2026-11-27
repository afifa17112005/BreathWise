import { useState, useRef, useEffect } from 'react';
import {
  Send, Trash2, Leaf, AlertCircle, MessageCircle, Sparkles
} from 'lucide-react';
import { useAppStore } from '../store/appStore';
import { chatWithAI } from '../services/gemini';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import type { ChatMessage } from '../types';
import clsx from 'clsx';

const SUGGESTED_QUESTIONS = [
  'Is it safe to go outside today?',
  'How can I protect my family during severe smog?',
  'What can I do without buying an air purifier?',
  'What is the best time to ventilate my home?',
  'How can I reduce pollution during my commute?',
  'How can I protect children during polluted days?',
  'Why is AQI harmful to health?',
  'What can my community do about air pollution?',
];

function TypingIndicator() {
  return (
    <div className="flex items-end gap-2 mb-4">
      <div className="w-8 h-8 bg-gradient-to-br from-mint-400 to-forest-600 rounded-full flex items-center justify-center flex-shrink-0">
        <Leaf className="w-4 h-4 text-white" />
      </div>
      <div className="chat-bubble-ai flex items-center gap-1 py-3">
        <div className="typing-dot" style={{ animationDelay: '0ms' }} />
        <div className="typing-dot" style={{ animationDelay: '150ms' }} />
        <div className="typing-dot" style={{ animationDelay: '300ms' }} />
      </div>
    </div>
  );
}

function MessageBubble({ message }: { message: ChatMessage }) {
  const isUser = message.role === 'user';

  return (
    <div className={clsx('flex items-end gap-2 mb-4 animate-fade-in', isUser ? 'flex-row-reverse' : '')}>
      {/* Avatar */}
      {!isUser ? (
        <div className="w-8 h-8 bg-gradient-to-br from-mint-400 to-forest-600 rounded-full flex items-center justify-center flex-shrink-0">
          <Leaf className="w-4 h-4 text-white" />
        </div>
      ) : (
        <div className="w-8 h-8 bg-gradient-to-br from-sky-400 to-blue-500 rounded-full flex items-center justify-center flex-shrink-0">
          <span className="text-white text-xs font-bold">U</span>
        </div>
      )}

      {/* Bubble */}
      <div className={isUser ? 'chat-bubble-user' : 'chat-bubble-ai'}>
        {isUser ? (
          <p>{message.content}</p>
        ) : (
          <div className="prose prose-sm max-w-none">
            <ReactMarkdown remarkPlugins={[remarkGfm]}>{message.content}</ReactMarkdown>
          </div>
        )}
        <div className={clsx('text-[10px] mt-1 opacity-60', isUser ? 'text-white text-right' : 'text-slate-400')}>
          {new Date(message.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
        </div>
      </div>
    </div>
  );
}

export default function AIChat() {
  const { chatMessages, addChatMessage, clearChatMessages, isChatLoading, setChatLoading, aqiData, userProfile, aiAvailable } = useAppStore();
  const [input, setInput] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages, isChatLoading]);

  const sendMessage = async (text: string) => {
    if (!text.trim()) return;
    if (!aiAvailable) {
      alert('Gemini is not configured. Add GEMINI_API_KEY to the server .env file.');
      return;
    }

    const userMsg: ChatMessage = {
      id: `msg-${Date.now()}`,
      role: 'user',
      content: text.trim(),
      timestamp: new Date().toISOString(),
    };

    addChatMessage(userMsg);
    setInput('');
    setChatLoading(true);

    try {
      const response = await chatWithAI(
        chatMessages,
        text.trim(),
        aqiData,
        userProfile.location
      );

      const aiMsg: ChatMessage = {
        id: `msg-${Date.now()}-ai`,
        role: 'assistant',
        content: response,
        timestamp: new Date().toISOString(),
      };
      addChatMessage(aiMsg);
    } catch (error) {
      const errMsg: ChatMessage = {
        id: `msg-${Date.now()}-err`,
        role: 'assistant',
        content: error instanceof Error ? error.message : 'The AI request failed. Check the server configuration and try again.',
        timestamp: new Date().toISOString(),
      };
      addChatMessage(errMsg);
    } finally {
      setChatLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sendMessage(input);
  };

  return (
    <div className="flex flex-col h-[calc(100vh-10rem)] animate-fade-in max-w-3xl mx-auto">

      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 bg-gradient-to-br from-mint-400 to-forest-600 rounded-2xl flex items-center justify-center shadow-glow-mint">
            <Sparkles className="w-5 h-5 text-white" />
          </div>
          <div>
            <h2 className="font-bold text-slate-800">BreatheWise AI Assistant</h2>
            <p className="text-xs text-slate-500 flex items-center gap-1">
              <span className={clsx('w-1.5 h-1.5 rounded-full', aiAvailable ? 'bg-mint-500 animate-pulse-soft' : 'bg-slate-400')} />
              {aiAvailable ? 'AI Active' : 'AI unavailable — configure server key'}
            </p>
          </div>
        </div>
        {chatMessages.length > 0 && (
          <button
            onClick={clearChatMessages}
            className="btn-ghost text-slate-500 hover:text-red-500 flex items-center gap-1 text-sm"
          >
            <Trash2 className="w-4 h-4" />
            Clear
          </button>
        )}
      </div>

      {!aiAvailable && (
        <div className="demo-banner mb-3">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          <span>Add GEMINI_API_KEY to the server .env file to chat with the AI assistant.</span>
        </div>
      )}

      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto bg-white rounded-2xl border border-slate-100 shadow-card p-4">

        {/* Welcome / Empty State */}
        {chatMessages.length === 0 && (
          <div className="flex flex-col items-center justify-center h-full text-center py-8">
            <div className="w-16 h-16 bg-gradient-to-br from-mint-100 to-sky-100 rounded-full flex items-center justify-center mb-4">
              <MessageCircle className="w-8 h-8 text-mint-600" />
            </div>
            <h3 className="font-bold text-slate-800 mb-2 text-lg">Ask BreatheWise AI</h3>
            <p className="text-sm text-slate-500 max-w-sm mb-6">
              Your personal air quality guide. Ask about AQI health impacts, protecting your family,
              or how to improve your daily routine.
            </p>

            {/* Suggested Questions */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 w-full max-w-lg">
              {SUGGESTED_QUESTIONS.map((q) => (
                <button
                  key={q}
                  onClick={() => sendMessage(q)}
                  disabled={!aiAvailable}
                  className="text-left p-3 bg-slate-50 hover:bg-mint-50 border border-slate-100 hover:border-mint-200 rounded-xl text-sm text-slate-600 hover:text-mint-700 transition-all duration-200"
                >
                  💬 {q}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Messages */}
        {chatMessages.map((msg) => (
          <MessageBubble key={msg.id} message={msg} />
        ))}

        {/* Typing Indicator */}
        {isChatLoading && <TypingIndicator />}

        <div ref={messagesEndRef} />
      </div>

      {/* Suggested Questions (when chat has messages) */}
      {chatMessages.length > 0 && !isChatLoading && (
        <div className="mt-2 flex gap-2 overflow-x-auto pb-1">
          {SUGGESTED_QUESTIONS.slice(0, 4).map((q) => (
            <button
              key={q}
              onClick={() => sendMessage(q)}
              disabled={!aiAvailable}
              className="flex-shrink-0 text-xs bg-white border border-slate-200 hover:border-mint-300 hover:bg-mint-50 text-slate-600 hover:text-mint-700 px-3 py-1.5 rounded-xl transition-all duration-200"
            >
              {q}
            </button>
          ))}
        </div>
      )}

      {/* Input */}
      <form onSubmit={handleSubmit} className="mt-3 flex gap-2">
        <input
          ref={inputRef}
          className="input flex-1"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask about air quality, health tips, home improvements..."
          disabled={isChatLoading || !aiAvailable}
        />
        <button
          type="submit"
          disabled={!input.trim() || isChatLoading || !aiAvailable}
          className="btn-primary px-4 py-3 disabled:opacity-50"
        >
          <Send className="w-5 h-5" />
        </button>
      </form>

      <p className="text-xs text-slate-400 text-center mt-2">
        AI advice is for general guidance only. Consult a medical professional for health concerns.
      </p>
    </div>
  );
}
