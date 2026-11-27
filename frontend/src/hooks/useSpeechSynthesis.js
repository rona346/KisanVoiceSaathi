import { useCallback, useEffect, useRef, useState } from 'react';

function isSpeechSynthesisSupported() {
  return (
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    'SpeechSynthesisUtterance' in window
  );
}

function selectVoiceForLanguage(voices, language) {
  if (!Array.isArray(voices) || voices.length === 0) {
    return null;
  }

  const preferredLangs =
    language === 'hi' ? ['hi-in', 'hi'] : ['en-in', 'en-gb', 'en-us', 'en'];

  for (const prefix of preferredLangs) {
    const match = voices.find((voice) =>
      voice.lang?.toLowerCase().startsWith(prefix)
    );
    if (match) {
      return match;
    }
  }

  return null;
}

export function useSpeechSynthesis({ language }) {
  const isSupported = isSpeechSynthesisSupported();
  const [voices, setVoices] = useState(() =>
    isSupported ? window.speechSynthesis.getVoices() : []
  );
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [speechError, setSpeechError] = useState(null); // 'unsupported' | 'no-voice' | 'synthesis-error' | null
  const utteranceRef = useRef(null);

  useEffect(() => {
    if (!isSupported) return undefined;

    const loadVoices = () => {
      setVoices(window.speechSynthesis.getVoices());
    };

    loadVoices();
    window.speechSynthesis.addEventListener?.('voiceschanged', loadVoices);

    return () => {
      window.speechSynthesis.removeEventListener?.('voiceschanged', loadVoices);
      window.speechSynthesis.cancel();
    };
  }, [isSupported]);

  const matchedVoice = selectVoiceForLanguage(voices, language);
  const hasMatchingVoice = voices.length === 0 || Boolean(matchedVoice);

  const stop = useCallback(() => {
    if (!isSupported) return;
    window.speechSynthesis.cancel();
    utteranceRef.current = null;
    setIsSpeaking(false);
  }, [isSupported]);

  const speak = useCallback(
    (text, langOverride) => {
      const targetLang = langOverride || language;
      if (!isSupported) {
        setSpeechError('unsupported');
        return;
      }

      const cleaned = (text || '').trim();
      if (!cleaned) return;

      window.speechSynthesis.cancel();
      setSpeechError(null);

      const availableVoices = window.speechSynthesis.getVoices();
      const voice = selectVoiceForLanguage(
        availableVoices.length > 0 ? availableVoices : voices,
        targetLang
      );

      if (availableVoices.length > 0 && !voice) {
        setSpeechError('no-voice');
      }

      const utterance = new SpeechSynthesisUtterance(cleaned);
      utterance.lang = targetLang === 'hi' ? 'hi-IN' : 'en-IN';
      if (voice) {
        utterance.voice = voice;
      }

      utterance.onstart = () => {
        setIsSpeaking(true);
      };

      utterance.onend = () => {
        utteranceRef.current = null;
        setIsSpeaking(false);
      };

      utterance.onerror = (event) => {
        utteranceRef.current = null;
        setIsSpeaking(false);
        if (event?.error !== 'interrupted' && event?.error !== 'canceled') {
          setSpeechError('synthesis-error');
        }
      };

      utteranceRef.current = utterance;

      try {
        window.speechSynthesis.speak(utterance);
      } catch {
        utteranceRef.current = null;
        setIsSpeaking(false);
        setSpeechError('synthesis-error');
      }
    },
    [isSupported, language, voices]
  );

  const clearSpeechError = useCallback(() => {
    setSpeechError(null);
  }, []);

  return {
    isSupported,
    isSpeaking,
    speechError,
    hasMatchingVoice,
    speak,
    stop,
    clearSpeechError,
  };
}
