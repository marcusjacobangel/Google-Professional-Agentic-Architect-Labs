import { useEffect, useRef, useState } from 'react';
import {
  MessageSquare,
  Mic,
  MicOff,
  Plus,
  RotateCcw,
  Send,
  ShoppingBag,
  Square,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { getProductById } from '../data/catalog';
import {
  CHAT_STARTER_PROMPTS,
  type ChatActionId,
  type ChatMessage,
} from '../lib/chatbotEngine';
import { useVoiceControl } from '../hooks/useVoiceControl';
import { SafeImage } from './SafeImage';

interface ChatbotWidgetProps {
  messages: ChatMessage[];
  open: boolean;
  onToggleOpen: (open: boolean) => void;
  onSendMessage: (text: string) => void;
  onResetChat: () => void;
  onAction: (action: ChatActionId) => void;
  onAddToBag: (productId: string) => void;
  onAddToPlan: (productId: string) => void;
  onOpenProduct: (productId: string) => void;
}

export function ChatbotWidget({
  messages,
  open,
  onToggleOpen,
  onSendMessage,
  onResetChat,
  onAction,
  onAddToBag,
  onAddToPlan,
  onOpenProduct,
}: ChatbotWidgetProps) {
  const [draft, setDraft] = useState('');
  const [autoSpeak, setAutoSpeak] = useState(false);
  const endRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const lastSpokenMsgIdRef = useRef<string | null>(messages[messages.length - 1]?.id ?? null);

  const voice = useVoiceControl();

  useEffect(() => {
    if (open) {
      endRef.current?.scrollIntoView({ behavior: 'smooth' });
      const timer = setTimeout(() => inputRef.current?.focus(), 80);
      return () => clearTimeout(timer);
    } else {
      voice.stopListening();
      voice.stopSpeaking();
    }
  }, [open, messages.length, voice.stopListening, voice.stopSpeaking]);

  // Auto-read newly arriving assistant replies when Auto-Read is enabled
  useEffect(() => {
    if (!open || !autoSpeak || !voice.supportsSynthesis) return;
    const latest = messages[messages.length - 1];
    if (!latest || latest.sender !== 'assistant') return;
    if (latest.id === lastSpokenMsgIdRef.current) return;
    lastSpokenMsgIdRef.current = latest.id;
    const extra = latest.bullets?.length ? ` ${latest.bullets.slice(0, 3).join('. ')}.` : '';
    voice.speak(`${latest.text}${extra}`, latest.id);
  }, [messages, open, autoSpeak, voice.supportsSynthesis, voice.speak]);

  useEffect(() => {
    if (!open) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') onToggleOpen(false);
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onToggleOpen]);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const cleaned = draft.trim();
    if (!cleaned) return;
    voice.clearError();
    onSendMessage(cleaned);
    setDraft('');
  }

  function handleMicToggle() {
    if (voice.isListening) {
      voice.stopListening();
      return;
    }
    voice.startListening({
      onFinalTranscript: (transcript) => {
        onSendMessage(transcript);
        setDraft('');
      },
    });
  }

  return (
    <>
      {/* Compact bottom-right launcher */}
      {!open && (
        <button
          type="button"
          onClick={() => onToggleOpen(true)}
          aria-label="Open CymbalMart Assistant chat"
          className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2 px-4 py-3 text-sm font-medium text-[#FAF9F7] bg-[#1F4337] hover:bg-[#17332A] rounded-full shadow-lg transition-transform duration-150 hover:-translate-y-0.5 cursor-pointer whitespace-nowrap"
        >
          <MessageSquare className="w-4 h-4 stroke-[1.75]" aria-hidden="true" />
          <span>CymbalMart Assistant</span>
        </button>
      )}

      {/* Assistant Chat Panel */}
      {open && (
        <aside
          aria-label="CymbalMart Assistant"
          className="fixed bottom-4 right-4 left-4 sm:left-auto sm:bottom-5 sm:right-5 z-40 sm:w-[400px] h-[min(620px,calc(100vh-2rem))] bg-[#FAF9F7] border border-[#E6E4DF] rounded-lg shadow-2xl flex flex-col overflow-hidden"
        >
          {/* Header */}
          <div className="px-5 py-3.5 bg-white border-b border-[#E6E4DF] flex items-center justify-between gap-3 shrink-0">
            <div className="min-w-0">
              <h2 className="font-display text-lg font-medium text-[#171715] leading-tight">
                CymbalMart Assistant
              </h2>
              <p className="text-[11px] text-[#615F59]">
                {voice.supportsRecognition
                  ? 'Voice & text · Local, no API key'
                  : 'Text mode (voice unavailable in browser)'}
              </p>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              {voice.supportsSynthesis && (
                <button
                  type="button"
                  onClick={() => {
                    if (autoSpeak) {
                      setAutoSpeak(false);
                      voice.stopSpeaking();
                    } else {
                      setAutoSpeak(true);
                      lastSpokenMsgIdRef.current = messages[messages.length - 1]?.id ?? null;
                    }
                  }}
                  aria-label={autoSpeak ? 'Disable automatic voice replies' : 'Enable automatic voice replies'}
                  aria-pressed={autoSpeak}
                  title={autoSpeak ? 'Voice replies on' : 'Voice replies off'}
                  className={`p-2 rounded-md cursor-pointer transition-colors ${
                    autoSpeak
                      ? 'text-[#1F4337] bg-[#F2F0EC]'
                      : 'text-[#615F59] hover:text-[#171715]'
                  }`}
                >
                  {autoSpeak ? (
                    <Volume2 className="w-4 h-4" aria-hidden="true" />
                  ) : (
                    <VolumeX className="w-4 h-4" aria-hidden="true" />
                  )}
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  voice.stopListening();
                  voice.stopSpeaking();
                  voice.clearError();
                  lastSpokenMsgIdRef.current = null;
                  onResetChat();
                }}
                aria-label="Reset conversation"
                title="Reset conversation"
                className="p-2 text-[#615F59] hover:text-[#171715] rounded-md cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => onToggleOpen(false)}
                aria-label="Close CymbalMart Assistant"
                className="p-2 text-[#615F59] hover:text-[#171715] rounded-md cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
            {messages.map((msg) => {
              const isUser = msg.sender === 'user';
              const isThisSpeaking = voice.isSpeaking && voice.speakingId === msg.id;
              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
                >
                  <div
                    className={`max-w-[90%] rounded-lg px-3.5 py-2.5 text-sm leading-relaxed ${
                      isUser
                        ? 'bg-[#1F4337] text-[#FAF9F7]'
                        : 'bg-white border border-[#E6E4DF] text-[#171715]'
                    }`}
                  >
                    <p>{msg.text}</p>

                    {msg.bullets && msg.bullets.length > 0 && (
                      <ul className="mt-2 space-y-1 text-xs text-[#615F59]">
                        {msg.bullets.map((line, i) => (
                          <li key={i} className="flex items-start gap-2">
                            <span aria-hidden="true" className="text-[#1F4337]">—</span>
                            <span>{line}</span>
                          </li>
                        ))}
                      </ul>
                    )}

                    {/* Inline catalog results */}
                    {msg.productIds && msg.productIds.length > 0 && (
                      <div className="mt-3 divide-y divide-[#E6E4DF] border-t border-[#E6E4DF]">
                        {msg.productIds.map((pid) => {
                          const product = getProductById(pid);
                          if (!product) return null;
                          return (
                            <div key={pid} className="py-2.5 flex items-start gap-2.5">
                              <button
                                type="button"
                                onClick={() => onOpenProduct(pid)}
                                className="w-12 h-12 rounded overflow-hidden bg-[#EFECE6] shrink-0 cursor-pointer"
                              >
                                <SafeImage
                                  src={product.image}
                                  alt={product.name}
                                  objectPosition={product.imagePosition}
                                  className="w-full h-full object-cover"
                                />
                              </button>
                              <div className="min-w-0 flex-1">
                                <button
                                  type="button"
                                  onClick={() => onOpenProduct(pid)}
                                  className="text-left text-xs font-semibold text-[#171715] hover:text-[#1F4337] leading-snug line-clamp-1 cursor-pointer"
                                >
                                  {product.name}
                                </button>
                                <p className="text-[11px] font-mono text-[#615F59] tabular-nums">
                                  ${product.price.toFixed(2)} · {product.packLabel}
                                </p>
                                <div className="mt-1.5 flex items-center gap-3 text-[11px] font-medium">
                                  <button
                                    type="button"
                                    onClick={() => onAddToBag(pid)}
                                    className="inline-flex items-center gap-1 text-[#1F4337] hover:underline cursor-pointer"
                                  >
                                    <ShoppingBag className="w-3 h-3" aria-hidden="true" />
                                    <span>Add to Bag</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => onAddToPlan(pid)}
                                    className="inline-flex items-center gap-1 text-[#615F59] hover:text-[#171715] cursor-pointer"
                                  >
                                    <Plus className="w-3 h-3" aria-hidden="true" />
                                    <span>Add to Plan</span>
                                  </button>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {/* Action buttons */}
                    {msg.actions && msg.actions.length > 0 && (
                      <div className="mt-3 pt-2.5 border-t border-[#E6E4DF] flex flex-wrap gap-2">
                        {msg.actions.map((act) => (
                          <button
                            key={act.label}
                            type="button"
                            onClick={() => onAction(act.action)}
                            className="px-2.5 py-1 text-xs font-medium text-[#1F4337] bg-[#F2F0EC] hover:bg-[#E6E3DC] rounded transition-colors cursor-pointer"
                          >
                            {act.label}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Timestamp & manual Listen button for assistant replies */}
                  <div className="flex items-center gap-3 mt-1 px-1">
                    <span className="text-[10px] font-mono text-[#8E8B83] tabular-nums">
                      {msg.timestamp}
                    </span>
                    {!isUser && voice.supportsSynthesis && (
                      <button
                        type="button"
                        onClick={() => {
                          if (isThisSpeaking) {
                            voice.stopSpeaking();
                          } else {
                            const extra = msg.bullets?.length
                              ? ` ${msg.bullets.slice(0, 3).join('. ')}.`
                              : '';
                            voice.speak(`${msg.text}${extra}`, msg.id);
                          }
                        }}
                        className="inline-flex items-center gap-1 text-[10px] font-medium text-[#615F59] hover:text-[#1F4337] cursor-pointer"
                      >
                        {isThisSpeaking ? (
                          <>
                            <Square className="w-2.5 h-2.5 fill-current" aria-hidden="true" />
                            <span>Stop</span>
                          </>
                        ) : (
                          <>
                            <Volume2 className="w-3 h-3" aria-hidden="true" />
                            <span>Listen</span>
                          </>
                        )}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}

            {/* Starter prompt links when conversation is fresh */}
            {messages.length <= 2 && (
              <div className="pt-2">
                <p className="text-[11px] font-medium text-[#615F59] mb-2">
                  Quick questions
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {CHAT_STARTER_PROMPTS.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      onClick={() => onSendMessage(prompt)}
                      className="px-2.5 py-1.5 text-xs text-[#171715] bg-white border border-[#E6E4DF] hover:border-[#1F4337] rounded-md transition-colors cursor-pointer"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div ref={endRef} />
          </div>

          {/* Live Voice Listening Bar */}
          {voice.isListening && (
            <div className="px-4 py-2.5 bg-[#F2F0EC] border-t border-[#E6E4DF] flex items-center justify-between gap-3 text-xs shrink-0">
              <div className="min-w-0 flex-1">
                <p className="font-medium text-[#1F4337]">
                  Listening… {voice.interimTranscript ? `"${voice.interimTranscript}"` : 'speak your request'}
                </p>
              </div>
              <button
                type="button"
                onClick={voice.stopListening}
                className="px-2.5 py-1 text-[11px] font-medium text-[#FAF9F7] bg-[#1F4337] rounded whitespace-nowrap cursor-pointer"
              >
                Stop
              </button>
            </div>
          )}

          {/* Voice Fallback / Permission Notice */}
          {voice.voiceError && !voice.isListening && (
            <div className="px-4 py-2 bg-[#FAF3EF] border-t border-[#E6D1C7] flex items-center justify-between gap-2 text-[11px] text-[#702E22] shrink-0">
              <span className="leading-snug">{voice.voiceError}</span>
              <button
                type="button"
                onClick={voice.clearError}
                aria-label="Dismiss voice notice"
                className="p-0.5 hover:opacity-70 cursor-pointer shrink-0"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          )}

          {/* Input composer with Voice Mic button + Manual Text Fallback */}
          <form
            onSubmit={handleSubmit}
            className="p-3 bg-white border-t border-[#E6E4DF] flex items-center gap-2 shrink-0"
          >
            <button
              type="button"
              onClick={handleMicToggle}
              aria-label={voice.isListening ? 'Stop voice input' : 'Start voice input'}
              title={
                voice.supportsRecognition
                  ? voice.isListening
                    ? 'Stop listening'
                    : 'Speak your message'
                  : 'Voice unavailable in this browser — type instead'
              }
              className={`h-10 w-10 inline-flex items-center justify-center rounded-md border transition-colors shrink-0 cursor-pointer ${
                voice.isListening
                  ? 'bg-[#8B3A2B] border-[#8B3A2B] text-[#FAF9F7]'
                  : voice.supportsRecognition
                    ? 'bg-[#FAF9F7] border-[#D8D5CE] text-[#171715] hover:border-[#1F4337] hover:text-[#1F4337]'
                    : 'bg-[#F2F0EC] border-[#E6E4DF] text-[#8E8B83]'
              }`}
            >
              {voice.isListening ? (
                <MicOff className="w-4 h-4" aria-hidden="true" />
              ) : (
                <Mic className="w-4 h-4" aria-hidden="true" />
              )}
            </button>
            <input
              ref={inputRef}
              type="text"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder={
                voice.isListening
                  ? 'Listening… or type manually'
                  : 'Speak or type a question…'
              }
              className="flex-1 h-10 px-3 rounded-md border border-[#D8D5CE] bg-[#FAF9F7] text-sm text-[#171715] placeholder:text-[#8E8B83] focus:border-[#1F4337] focus:bg-white focus:outline-none"
            />
            <button
              type="submit"
              aria-label="Send message"
              className="h-10 w-10 inline-flex items-center justify-center rounded-md bg-[#1F4337] hover:bg-[#17332A] text-[#FAF9F7] transition-colors shrink-0 cursor-pointer"
            >
              <Send className="w-4 h-4" aria-hidden="true" />
            </button>
          </form>
        </aside>
      )}
    </>
  );
}

