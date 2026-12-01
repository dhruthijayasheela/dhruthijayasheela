import React, { useEffect, useRef, useState } from 'react';
import { Mic, MicOff, Send, Trash2, Volume2, VolumeX, AlertCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { apiRequest } from '../services/apiClient';
import type { ChatMessage, SupportedLanguage } from '../types';

const LANGUAGES: { label: SupportedLanguage; native: string; speechCode: string }[] = [
  { label: 'English', native: 'English', speechCode: 'en-IN' },
  { label: 'Kannada', native: 'ಕನ್ನಡ', speechCode: 'kn-IN' },
  { label: 'Hindi', native: 'हिन्दी', speechCode: 'hi-IN' },
  { label: 'Tamil', native: 'தமிழ்', speechCode: 'ta-IN' },
  { label: 'Telugu', native: 'తెలుగు', speechCode: 'te-IN' },
];

const SUGGESTED_QUESTIONS: Record<SupportedLanguage, string[]> = {
  English: [
    'How should I prepare soil before sowing Kharif paddy?',
    'What are safe drip irrigation practices for turmeric?',
    'How do I store harvested wheat to prevent moisture damage?',
    'What visual signs distinguish nitrogen deficiency from fungal leaf blight?',
  ],
  Kannada: [
    'ಭತ್ತದ ನಾಟಿಗೆ ಮೊದಲು ಮಣ್ಣನ್ನು ಹೇಗೆ ಸಿದ್ಧಪಡಿಸಬೇಕು?',
    'ಅರಿಶಿನ ಬೆಳೆಗೆ ಹನಿ ನೀರಾವರಿ ಪದ್ಧತಿಯ ಪ್ರಯೋಜನಗಳೇನು?',
    'ಕಟಾವು ಮಾಡಿದ ಧಾನ್ಯವನ್ನು ತೇವಾಂಶದಿಂದ ಹೇಗೆ ರಕ್ಷಿಸುವುದು?',
  ],
  Hindi: [
    'खरीफ धान की रोपाई से पहले मिट्टी की तैयारी कैसे करें?',
    'हल्दी की फसल में ड्रिप सिंचाई का सही समय क्या है?',
    'कटाई के बाद अनाज को नमी से बचाने के सुरक्षित तरीके बताएं।',
  ],
  Tamil: [
    'நெல் நடவுக்கு முன் மண்ணை எவ்வாறு தயார் செய்ய வேண்டும்?',
    'மஞ்சள் பயிருக்கு சொட்டு நீர்ப்பாசன முறைகள் என்ன?',
    'அறுவடை செய்த தானியங்களை ஈரப்பதமின்றி சேமிப்பது எப்படி?',
  ],
  Telugu: [
    'వరి నాట్లకు ముందు నేలను ఎలా సిద్ధం చేయాలి?',
    'పసుపు పంటకు డ్రిప్ నీటిపారుదల పద్ధతులు ఏమిటి?',
    'కోత తర్వాత ధాన్యాన్ని తేమ లేకుండా ఎలా నిల్వ చేయాలి?',
  ],
};

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
}

export function AiAssistantPage() {
  const { user, isAuthenticated } = useAuth();
  const { showToast } = useToast();

  const [language, setLanguage] = useState<SupportedLanguage>(
    user?.farmerProfile?.preferredLanguage || 'English'
  );
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [error, setError] = useState('');
  const [listening, setListening] = useState(false);
  const [speakingId, setSpeakingId] = useState<string | null>(null);

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (user?.farmerProfile?.preferredLanguage) {
      setLanguage(user.farmerProfile.preferredLanguage);
    }
  }, [user]);

  useEffect(() => {
    if (!isAuthenticated) return;
    let active = true;
    setLoadingHistory(true);
    apiRequest<{ messages: ChatMessage[] }>('/api/ai/history')
      .then((res) => {
        if (active) setMessages(res.messages);
      })
      .catch(() => {
        // Non-blocking
      })
      .finally(() => {
        if (active) setLoadingHistory(false);
      });
    return () => {
      active = false;
    };
  }, [isAuthenticated]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending]);

  useEffect(() => {
    return () => {
      window.speechSynthesis?.cancel();
      recognitionRef.current?.stop();
    };
  }, []);

  const sendMessage = async (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed || sending) return;

    setError('');
    setInput('');
    const optimisticId = `temp_${Date.now()}`;
    const optimisticMsg: ChatMessage = {
      id: optimisticId,
      role: 'user',
      content: trimmed,
      language,
      createdAt: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, optimisticMsg]);
    setSending(true);

    try {
      const res = await apiRequest<{
        userMessage: ChatMessage;
        assistantMessage: ChatMessage;
      }>('/api/ai/chat', {
        method: 'POST',
        body: JSON.stringify({ message: trimmed, language }),
      });

      setMessages((prev) => [
        ...prev.filter((m) => m.id !== optimisticId),
        res.userMessage,
        res.assistantMessage,
      ]);
    } catch (err) {
      setMessages((prev) => prev.filter((m) => m.id !== optimisticId));
      setError(err instanceof Error ? err.message : 'AI assistant request failed.');
    } finally {
      setSending(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sendMessage(input);
  };

  const handleClearChat = async () => {
    window.speechSynthesis?.cancel();
    setSpeakingId(null);
    if (isAuthenticated) {
      try {
        await apiRequest('/api/ai/history', { method: 'DELETE' });
      } catch {
        // ignore
      }
    }
    setMessages([]);
    showToast('Conversation cleared.');
  };

  const toggleVoiceInput = () => {
    if (listening) {
      recognitionRef.current?.stop();
      setListening(false);
      return;
    }

    const SpeechRecCtor =
      (window as unknown as { SpeechRecognition?: new () => SpeechRecognitionLike }).SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => SpeechRecognitionLike })
        .webkitSpeechRecognition;

    if (!SpeechRecCtor) {
      showToast('Voice input is not supported in this browser. Please type your question.', 'info');
      return;
    }

    const langObj = LANGUAGES.find((l) => l.label === language) || LANGUAGES[0];
    const recognition = new SpeechRecCtor();
    recognition.lang = langObj.speechCode;
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    recognition.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript || '';
      if (transcript) {
        setInput((prev) => (prev ? `${prev} ${transcript}` : transcript));
      }
    };
    recognition.onerror = () => {
      setListening(false);
      showToast('Microphone capture stopped or permission denied.', 'error');
    };
    recognition.onend = () => {
      setListening(false);
    };

    recognitionRef.current = recognition;
    setListening(true);
    recognition.start();
  };

  const toggleSpeak = (msg: ChatMessage) => {
    if (!('speechSynthesis' in window)) {
      showToast('Text-to-speech is not supported in this browser.', 'info');
      return;
    }
    if (speakingId === msg.id) {
      window.speechSynthesis.cancel();
      setSpeakingId(null);
      return;
    }

    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(msg.content);
    const langObj = LANGUAGES.find((l) => l.label === msg.language) || LANGUAGES[0];
    utterance.lang = langObj.speechCode;
    utterance.onend = () => setSpeakingId(null);
    utterance.onerror = () => setSpeakingId(null);
    setSpeakingId(msg.id);
    window.speechSynthesis.speak(utterance);
  };

  const suggestions = SUGGESTED_QUESTIONS[language] || SUGGESTED_QUESTIONS.English;

  return (
    <div className="space-y-5">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#14221B]">AI Agricultural Assistant</h1>
          <p className="text-sm text-neutral-600 mt-0.5">
            Cultivation, soil health, irrigation, pest clues, and storage guidance in 5 languages.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 p-1 bg-white border border-neutral-200 rounded-lg">
            {LANGUAGES.map((lang) => (
              <button
                key={lang.label}
                type="button"
                onClick={() => setLanguage(lang.label)}
                className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  language === lang.label
                    ? 'bg-emerald-700 text-white'
                    : 'text-neutral-600 hover:text-[#14221B]'
                }`}
              >
                {lang.native}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleClearChat}
            disabled={messages.length === 0}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-neutral-200 bg-white text-xs font-medium text-neutral-700 hover:bg-neutral-50 disabled:opacity-50"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Clear Chat</span>
          </button>
        </div>
      </div>

      {/* Advisory Accuracy Note */}
      <div className="rounded-xl bg-white border border-neutral-200 px-4 py-3 flex items-start gap-3 text-xs text-neutral-600">
        <AlertCircle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
        <p>
          Guidance is generated by Gemini on the server for educational planning. Always verify
          chemical product labels, exact dosages, and local subsidy eligibility with your nearest
          Krishi Vigyan Kendra (KVK) or state agriculture officer.
        </p>
      </div>

      {/* Chat Viewport */}
      <div className="rounded-2xl bg-white border border-neutral-200 flex flex-col h-[560px]">
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {loadingHistory ? (
            <p className="text-sm text-neutral-500">Loading conversation history...</p>
          ) : messages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center max-w-xl mx-auto">
              <h2 className="text-lg font-semibold text-[#14221B]">
                Ask a Farming Question in {language}
              </h2>
              <p className="text-sm text-neutral-600 mt-1">
                Choose a suggested topic below, type your question, or tap the microphone to speak.
              </p>
              <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-2.5 w-full">
                {suggestions.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => sendMessage(q)}
                    className="text-left p-3 rounded-xl border border-neutral-200 bg-[#F8F7F4] hover:border-emerald-700 text-xs text-[#14221B] leading-relaxed transition-colors"
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[85%] sm:max-w-[75%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                    msg.role === 'user'
                      ? 'bg-emerald-700 text-white'
                      : 'bg-[#F8F7F4] border border-neutral-200 text-[#14221B]'
                  }`}
                >
                  <p>{msg.content}</p>
                  {msg.role === 'assistant' && (
                    <div className="mt-2 pt-2 border-t border-neutral-200/80 flex items-center justify-between gap-4 text-[11px] text-neutral-500">
                      <span>Language: {msg.language}</span>
                      <button
                        type="button"
                        onClick={() => toggleSpeak(msg)}
                        className="inline-flex items-center gap-1 text-emerald-700 font-medium hover:underline"
                      >
                        {speakingId === msg.id ? (
                          <>
                            <VolumeX className="w-3.5 h-3.5" />
                            <span>Stop Audio</span>
                          </>
                        ) : (
                          <>
                            <Volume2 className="w-3.5 h-3.5" />
                            <span>Listen</span>
                          </>
                        )}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))
          )}

          {sending && (
            <div className="flex justify-start">
              <div className="rounded-2xl px-4 py-3 text-sm bg-[#F8F7F4] border border-neutral-200 text-neutral-600">
                Preparing agronomic guidance in {language}...
              </div>
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        {error && (
          <div className="mx-5 mb-3 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-800">
            {error}
          </div>
        )}

        <form
          onSubmit={handleSubmit}
          className="p-4 border-t border-neutral-200 flex items-center gap-2.5"
        >
          <button
            type="button"
            onClick={toggleVoiceInput}
            aria-label={listening ? 'Stop voice input' : 'Start voice input'}
            title={listening ? 'Listening...' : `Speak in ${language}`}
            className={`p-2.5 rounded-lg border transition-colors shrink-0 ${
              listening
                ? 'border-red-300 bg-red-50 text-red-700'
                : 'border-neutral-300 bg-white text-neutral-700 hover:bg-neutral-50'
            }`}
          >
            {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
          </button>

          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={`Ask about crops, soil, irrigation, or storage in ${language}...`}
            className="flex-1 rounded-lg border border-neutral-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-700"
          />

          <button
            type="submit"
            disabled={sending || !input.trim()}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-emerald-700 text-white text-sm font-medium hover:bg-emerald-800 transition-colors disabled:opacity-50 shrink-0"
          >
            <Send className="w-4 h-4" />
            <span className="hidden sm:inline">Ask</span>
          </button>
        </form>
      </div>
    </div>
  );
}
