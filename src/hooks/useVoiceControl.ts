import { useCallback, useEffect, useRef, useState } from 'react';

interface SpeechRecognitionResultAlternative {
  transcript: string;
  confidence: number;
}

interface SpeechRecognitionResultItem {
  isFinal: boolean;
  length: number;
  [index: number]: SpeechRecognitionResultAlternative;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: SpeechRecognitionResultItem;
  };
}

interface SpeechRecognitionErrorEventLike {
  error: string;
  message?: string;
}

interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  onstart: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionLike;

declare global {
  interface Window {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  }
}

function getSpeechRecognitionCtor(): SpeechRecognitionConstructor | null {
  if (typeof window === 'undefined') return null;
  return window.SpeechRecognition ?? window.webkitSpeechRecognition ?? null;
}

function getSupportsSynthesis(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

export interface StartListeningOptions {
  onFinalTranscript: (transcript: string) => void;
  onInterimTranscript?: (transcript: string) => void;
}

export interface UseVoiceControlReturn {
  supportsRecognition: boolean;
  supportsSynthesis: boolean;
  isListening: boolean;
  interimTranscript: string;
  voiceError: string | null;
  isSpeaking: boolean;
  speakingId: string | null;
  startListening: (options: StartListeningOptions) => void;
  stopListening: () => void;
  clearError: () => void;
  speak: (text: string, id?: string) => void;
  stopSpeaking: () => void;
}

function mapSpeechError(errorCode: string): string {
  switch (errorCode) {
    case 'not-allowed':
    case 'service-not-allowed':
      return 'Microphone permission was blocked. Please allow mic access or continue typing below.';
    case 'no-speech':
      return 'No speech was detected. Try speaking again or type your request.';
    case 'audio-capture':
      return 'No microphone was found on this device. Please use the text input instead.';
    case 'network':
      return 'Browser speech recognition had a connection issue. Please use the text input.';
    default:
      return 'Voice input stopped unexpectedly. You can try again or type your message.';
  }
}

export function useVoiceControl(): UseVoiceControlReturn {
  const [supportsRecognition] = useState<boolean>(() => Boolean(getSpeechRecognitionCtor()));
  const [supportsSynthesis] = useState<boolean>(() => getSupportsSynthesis());
  const [isListening, setIsListening] = useState(false);
  const [interimTranscript, setInterimTranscript] = useState('');
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [speakingId, setSpeakingId] = useState<string | null>(null);

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);

  const stopListening = useCallback(() => {
    const rec = recognitionRef.current;
    if (rec) {
      try {
        rec.stop();
      } catch {
        // ignore if already stopped
      }
      recognitionRef.current = null;
    }
    setIsListening(false);
    setInterimTranscript('');
  }, []);

  const stopSpeaking = useCallback(() => {
    if (getSupportsSynthesis()) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
    setSpeakingId(null);
  }, []);

  const speak = useCallback(
    (text: string, id?: string) => {
      if (!getSupportsSynthesis() || !text.trim()) return;
      const synth = window.speechSynthesis;
      synth.cancel();

      const cleaned = text.replace(/\$/g, ' dollars ').replace(/×/g, ' times ').replace(/\s+/g, ' ').trim();
      const utterance = new SpeechSynthesisUtterance(cleaned);
      utterance.rate = 1.02;
      utterance.pitch = 1.0;

      utterance.onstart = () => {
        setIsSpeaking(true);
        setSpeakingId(id ?? 'active');
      };
      utterance.onend = () => {
        setIsSpeaking(false);
        setSpeakingId(null);
      };
      utterance.onerror = () => {
        setIsSpeaking(false);
        setSpeakingId(null);
      };

      synth.speak(utterance);
    },
    [],
  );

  const startListening = useCallback(
    (options: StartListeningOptions) => {
      const Ctor = getSpeechRecognitionCtor();
      if (!Ctor) {
        setVoiceError(
          'Speech recognition is not available in this browser. Please type your request instead.',
        );
        return;
      }

      // Stop any active speech or prior recognition session cleanly
      stopSpeaking();
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {
          // ignore
        }
      }

      setVoiceError(null);
      setInterimTranscript('');

      const recognition = new Ctor();
      recognition.lang = 'en-US';
      recognition.continuous = false;
      recognition.interimResults = true;
      recognition.maxAlternatives = 1;

      recognition.onstart = () => {
        setIsListening(true);
      };

      recognition.onresult = (event: SpeechRecognitionEventLike) => {
        let interim = '';
        let finalText = '';

        for (let i = event.resultIndex; i < event.results.length; i++) {
          const result = event.results[i];
          const text = result[0]?.transcript ?? '';
          if (result.isFinal) {
            finalText += text;
          } else {
            interim += text;
          }
        }

        if (interim) {
          setInterimTranscript(interim);
          options.onInterimTranscript?.(interim);
        }

        if (finalText.trim()) {
          setInterimTranscript('');
          options.onFinalTranscript(finalText.trim());
        }
      };

      recognition.onerror = (event: SpeechRecognitionErrorEventLike) => {
        if (event.error !== 'aborted') {
          setVoiceError(mapSpeechError(event.error));
        }
        setIsListening(false);
        setInterimTranscript('');
        recognitionRef.current = null;
      };

      recognition.onend = () => {
        setIsListening(false);
        setInterimTranscript('');
        recognitionRef.current = null;
      };

      recognitionRef.current = recognition;
      try {
        recognition.start();
      } catch {
        setVoiceError('Could not start voice input. Please use the text input below.');
        setIsListening(false);
        recognitionRef.current = null;
      }
    },
    [stopSpeaking],
  );

  const clearError = useCallback(() => setVoiceError(null), []);

  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {
          // ignore
        }
      }
      if (getSupportsSynthesis()) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  return {
    supportsRecognition,
    supportsSynthesis,
    isListening,
    interimTranscript,
    voiceError,
    isSpeaking,
    speakingId,
    startListening,
    stopListening,
    clearError,
    speak,
    stopSpeaking,
  };
}
