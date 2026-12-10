import { useState, useEffect, useRef } from 'react';
import {
  Sparkles,
  Send,
  ExternalLink,
  Loader2,
  RotateCcw,
  Bot,
  ShieldAlert,
} from 'lucide-react';
import api, { getApiErrorMessage } from '../services/api';
import { useDocumentTitle } from '../hooks/useDocumentTitle';

const SUGGESTED_QUESTIONS = [
  'What documents do I need for a Germany Student visa?',
  'What are estimated fees and processing times for Japan Tourist visa?',
  'How do I apply for a Canada Work permit?',
  'How does AI document verification work?',
  'What are the application tracking stages?',
];

export default function ChatbotPage() {
  useDocumentTitle('AI Visa Assistant');
  const [countries, setCountries] = useState([]);
  const [countryContext, setCountryContext] = useState('');
  const [aiMode, setAiMode] = useState('demo_kb');
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [sessionId, setSessionId] = useState(() => {
    const existing = localStorage.getItem('hfv_chat_page_session');
    if (existing) return existing;
    const id = `page_${Date.now().toString(36)}`;
    localStorage.setItem('hfv_chat_page_session', id);
    return id;
  });

  const welcomeMessage = {
    role: 'assistant',
    content:
      'Welcome to the Hassle-Free Visa AI Guide! Select a destination context or ask any question about visa categories, document checklists, fees, or tracking steps.',
    sources: [],
    mode: aiMode,
  };

  const [messages, setMessages] = useState([welcomeMessage]);
  const endRef = useRef(null);

  useEffect(() => {
    api
      .get('/countries')
      .then((res) => setCountries(res.data.countries || []))
      .catch(() => {});

    api
      .get('/health')
      .then((res) => {
        if (res.data?.integrations?.aiChatbotMode) {
          setAiMode(res.data.integrations.aiChatbotMode);
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    api
      .get(`/chatbot/history?sessionId=${encodeURIComponent(sessionId)}`)
      .then((res) => {
        if (res.data?.messages?.length > 0) {
          setMessages([welcomeMessage, ...res.data.messages]);
        }
      })
      .catch(() => {});
  }, [sessionId]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const modeLabel = (mode) => {
    if (mode === 'gemini') return 'Real AI (Gemini)';
    if (mode === 'openai') return 'Real AI (OpenAI)';
    return 'Demo Knowledge Base';
  };

  const handleSend = async (overrideText) => {
    const text = (overrideText ?? input).trim();
    if (!text || sending) return;

    setInput('');
    setMessages((prev) => [...prev, { role: 'user', content: text }]);
    setSending(true);

    try {
      const { data } = await api.post('/chatbot/message', {
        message: text,
        sessionId,
        countryContext,
      });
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
          content: `Could not generate a response: ${getApiErrorMessage(err)}`,
          sources: [],
          mode: aiMode,
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  const startNewSession = () => {
    const id = `page_${Date.now().toString(36)}`;
    localStorage.setItem('hfv_chat_page_session', id);
    setSessionId(id);
    setMessages([welcomeMessage]);
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-skybrand-600">
            Conversational Visa Guidance
          </span>
          <h1 className="mt-1 text-3xl font-extrabold text-navy-900">AI Visa Assistant</h1>
        </div>
        <div className="flex items-center gap-2.5">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${
              aiMode === 'gemini' || aiMode === 'openai'
                ? 'bg-emerald-100 text-emerald-800'
                : 'bg-amber-100 text-amber-900'
            }`}
          >
            <Bot className="h-3.5 w-3.5" />
            {modeLabel(aiMode)}
          </span>
          <button type="button" onClick={startNewSession} className="btn-secondary py-2 px-3 text-xs">
            <RotateCcw className="h-3.5 w-3.5" /> New Chat
          </button>
        </div>
      </div>

      {/* Mode & Official Verification Notice */}
      <div className="flex items-start gap-3 rounded-2xl border border-skybrand-200 bg-skybrand-50/70 p-4 text-xs text-navy-900">
        <ShieldAlert className="h-5 w-5 text-skybrand-600 shrink-0 mt-0.5" />
        <p className="leading-relaxed">
          {aiMode === 'demo_kb' ? (
            <>
              <strong>Demo Knowledge Base Mode Active:</strong> No external Gemini/OpenAI API key
              is configured, so answers are generated directly from our structured MongoDB country
              and requirement catalog.
            </>
          ) : (
            <>
              <strong>Live AI Mode Active ({modeLabel(aiMode)}):</strong> Responses combine AI
              reasoning with our structured database context.
            </>
          )}{' '}
          Never treat assistant replies as official legal advice—always verify rules on the linked
          official government portal.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-4">
        {/* Sidebar Context & Prompts */}
        <div className="space-y-4">
          <div className="card-surface p-4 space-y-2.5">
            <label className="block text-xs font-bold text-navy-900">
              Destination Context (Optional)
            </label>
            <select
              value={countryContext}
              onChange={(e) => setCountryContext(e.target.value)}
              className="input-field text-xs"
            >
              <option value="">Auto-detect from question</option>
              {countries.map((c) => (
                <option key={c._id} value={c.slug}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div className="card-surface p-4 space-y-2">
            <p className="text-xs font-bold text-navy-900">Try Asking:</p>
            {SUGGESTED_QUESTIONS.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => handleSend(q)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-left text-xs font-medium text-navy-900 hover:border-skybrand-300 hover:bg-skybrand-50"
              >
                {q}
              </button>
            ))}
          </div>
        </div>

        {/* Chat Box */}
        <div className="lg:col-span-3 card-surface flex h-[540px] flex-col overflow-hidden">
          <div className="flex items-center gap-2 border-b border-slate-100 bg-navy-900 px-5 py-3.5 text-white">
            <Sparkles className="h-4 w-4 text-skybrand-400" />
            <span className="text-sm font-bold">Visa Guidance Conversation</span>
          </div>

          <div className="flex-1 space-y-4 overflow-y-auto bg-slate-50 p-5">
            {messages.map((m, idx) => (
              <div
                key={idx}
                className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}
              >
                {m.role === 'assistant' && (
                  <span
                    className={`mb-1 inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                      m.mode === 'gemini' || m.mode === 'openai'
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-skybrand-100 text-skybrand-800'
                    }`}
                  >
                    <Bot className="h-3 w-3" />
                    {modeLabel(m.mode)}
                  </span>
                )}
                <div
                  className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-line ${
                    m.role === 'user'
                      ? 'bg-navy-900 text-white rounded-br-sm'
                      : 'border border-slate-200 bg-white text-slate-800 rounded-bl-sm shadow-xs'
                  }`}
                >
                  {m.content}
                </div>
                {m.sources?.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-2">
                    {m.sources.map((src, sIdx) => (
                      <a
                        key={sIdx}
                        href={src.url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 rounded-full bg-skybrand-50 px-3 py-1 text-xs font-semibold text-skybrand-700 hover:bg-skybrand-100"
                      >
                        {src.label} <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    ))}
                  </div>
                )}
              </div>
            ))}
            {sending && (
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <Loader2 className="h-4 w-4 animate-spin text-skybrand-600" />
                Preparing visa guidance...
              </div>
            )}
            <div ref={endRef} />
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
            className="flex items-center gap-2.5 border-t border-slate-200 bg-white p-4"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about country requirements, documents, fees, or tracking..."
              className="input-field"
            />
            <button
              type="submit"
              disabled={sending || !input.trim()}
              className="btn-primary px-5"
            >
              <Send className="h-4 w-4" /> Send
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
