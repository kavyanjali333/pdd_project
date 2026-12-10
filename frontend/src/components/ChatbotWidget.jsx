import { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  MessageSquareText,
  X,
  Send,
  Sparkles,
  ExternalLink,
  Loader2,
  Maximize2,
  Bot,
} from 'lucide-react';
import api, { getApiErrorMessage } from '../services/api';

const QUICK_PROMPTS = [
  'What documents do I need for a Germany Student visa?',
  'Estimated fees and processing time for UK Tourist visa',
  'How does AI passport OCR verification work?',
];

const INITIAL_WELCOME = {
  role: 'assistant',
  content:
    'Hi! I am your Hassle-Free Visa AI Assistant. Ask me about country visa categories, estimated fees, document requirements, or tracking steps.',
  sources: [],
  mode: 'demo_kb',
};

export default function ChatbotWidget() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [aiMode, setAiMode] = useState('demo_kb');
  const [sessionId] = useState(() => {
    const existing = localStorage.getItem('hfv_chat_session');
    if (existing) return existing;
    const id = `sess_${Date.now().toString(36)}`;
    localStorage.setItem('hfv_chat_session', id);
    return id;
  });
  const [messages, setMessages] = useState([INITIAL_WELCOME]);

  const endRef = useRef(null);

  useEffect(() => {
    api
      .get('/health')
      .then((res) => {
        if (res.data?.integrations?.aiChatbotMode) {
          setAiMode(res.data.integrations.aiChatbotMode);
        }
      })
      .catch(() => {});

    api
      .get(`/chatbot/history?sessionId=${encodeURIComponent(sessionId)}`)
      .then((res) => {
        if (res.data?.messages?.length > 0) {
          setMessages([INITIAL_WELCOME, ...res.data.messages]);
        }
      })
      .catch(() => {});
  }, [sessionId]);

  useEffect(() => {
    if (open) {
      endRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, open]);

  const modeDisplay = (mode) => {
    if (mode === 'gemini') return 'Real AI (Gemini)';
    if (mode === 'openai') return 'Real AI (OpenAI)';
    return 'Demo KB Mode';
  };

  const sendMessage = async (textOverride) => {
    const text = (textOverride ?? input).trim();
    if (!text || sending) return;

    setInput('');
    setMessages((prev) => [...prev, { role: 'user', content: text }]);
    setSending(true);

    try {
      const { data } = await api.post('/chatbot/message', { message: text, sessionId });
      if (data.mode) setAiMode(data.mode);
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: data.reply,
          sources: data.sources || [],
          mode: data.mode || 'demo_kb',
        },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: `Unable to reach the assistant right now: ${getApiErrorMessage(err)}`,
          sources: [],
          mode: aiMode,
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="fixed bottom-5 right-5 z-50 no-print">
      {open ? (
        <div className="flex h-[540px] w-[370px] max-w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-3xl border border-skybrand-200 bg-white shadow-elevated">
          {/* Header */}
          <div className="flex items-center justify-between bg-navy-900 px-4 py-3.5 text-white">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-skybrand-600">
                <Sparkles className="h-4 w-4" />
              </div>
              <div>
                <p className="text-sm font-bold">AI Visa Assistant</p>
                <p className="text-[11px] text-skybrand-200">{modeDisplay(aiMode)}</p>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <Link
                to="/assistant"
                onClick={() => setOpen(false)}
                className="rounded-lg p-1.5 text-slate-300 hover:bg-navy-800 hover:text-white"
                title="Open Full AI Assistant Page"
              >
                <Maximize2 className="h-4 w-4" />
              </Link>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-lg p-1 text-slate-300 hover:bg-navy-800 hover:text-white"
                aria-label="Close AI Visa Assistant"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
          </div>

          {aiMode === 'demo_kb' && (
            <div className="border-b border-amber-200 bg-amber-50 px-3 py-1.5 text-[11px] text-amber-900">
              <strong>Demo Mode:</strong> Using structured MongoDB visa knowledge base (no external
              LLM API key set).
            </div>
          )}

          {/* Messages */}
          <div className="flex-1 space-y-3 overflow-y-auto bg-slate-50 p-4">
            {messages.map((m, idx) => (
              <div
                key={idx}
                className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}
              >
                {m.role === 'assistant' && (
                  <span
                    className={`mb-1 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      m.mode === 'gemini' || m.mode === 'openai'
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-skybrand-100 text-skybrand-800'
                    }`}
                  >
                    <Bot className="h-2.5 w-2.5" />
                    {modeDisplay(m.mode)}
                  </span>
                )}
                <div
                  className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed whitespace-pre-line ${
                    m.role === 'user'
                      ? 'bg-navy-900 text-white rounded-br-sm'
                      : 'border border-slate-200 bg-white text-slate-800 rounded-bl-sm shadow-xs'
                  }`}
                >
                  {m.content}
                </div>
                {m.sources?.length > 0 && (
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {m.sources.map((src, sIdx) => (
                      <a
                        key={sIdx}
                        href={src.url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 rounded-full bg-skybrand-50 px-2.5 py-1 text-[11px] font-semibold text-skybrand-700 hover:bg-skybrand-100"
                      >
                        {src.label} <ExternalLink className="h-3 w-3" />
                      </a>
                    ))}
                  </div>
                )}
              </div>
            ))}
            {sending && (
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <Loader2 className="h-4 w-4 animate-spin text-skybrand-600" />
                Checking structured visa guidance...
              </div>
            )}
            <div ref={endRef} />
          </div>

          {/* Quick prompts */}
          {messages.length <= 2 && (
            <div className="flex gap-1.5 overflow-x-auto border-t border-slate-100 bg-white px-3 py-2">
              {QUICK_PROMPTS.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => sendMessage(q)}
                  className="shrink-0 rounded-full border border-skybrand-200 bg-skybrand-50 px-2.5 py-1 text-[11px] font-medium text-skybrand-700 hover:bg-skybrand-100"
                >
                  {q}
                </button>
              ))}
            </div>
          )}

          {/* Input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage();
            }}
            className="flex items-center gap-2 border-t border-slate-200 bg-white p-3"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about visas, documents, fees..."
              className="input-field py-2 text-xs"
            />
            <button
              type="submit"
              disabled={sending || !input.trim()}
              className="btn-sky px-3 py-2"
              aria-label="Send message"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="flex items-center gap-2.5 rounded-full bg-navy-900 px-5 py-3.5 text-sm font-bold text-white shadow-elevated transition hover:bg-navy-800 hover:scale-[1.02]"
        >
          <MessageSquareText className="h-5 w-5 text-skybrand-400" />
          <span>Ask AI Visa Guide</span>
        </button>
      )}
    </div>
  );
}
