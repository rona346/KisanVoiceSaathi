import { useCallback, useEffect, useRef, useState } from 'react';

function getSpeechRecognitionConstructor() {
  if (typeof window === 'undefined') {
    return null;
  }
  return window.SpeechRecognition || window.webkitSpeechRecognition || null;
}

export function useSpeechRecognition({ language }) {
  const SpeechRecognition = getSpeechRecognitionConstructor();
  const isSupported = Boolean(SpeechRecognition);

  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [interimTranscript, setInterimTranscript] = useState('');
  const [errorType, setErrorType] = useState(null); // 'permission-denied' | 'no-speech' | 'generic' | null

  const recognitionRef = useRef(null);

  const stopListening = useCallback(() => {
    if (recognitionRef.current) {
      recognitionRef.current.stop();
    }
    setIsListening(false);
  }, []);

  const resetTranscript = useCallback(() => {
    setTranscript('');
    setInterimTranscript('');
    setErrorType(null);
  }, []);

  const startListening = useCallback(() => {
    if (!SpeechRecognition) {
      return;
    }

    setErrorType(null);
    setInterimTranscript('');

    // Stop any previous instance cleanly before starting a new session
    if (recognitionRef.current) {
      recognitionRef.current.abort();
    }

    const recognition = new SpeechRecognition();
    recognition.lang = language === 'hi' ? 'hi-IN' : 'en-IN';
    recognition.interimResults = true;
    recognition.continuous = false;
    recognition.maxAlternatives = 1;

    recognition.onstart = () => {
      setIsListening(true);
    };

    recognition.onresult = (event) => {
      let finalText = '';
      let interimText = '';

      for (let i = 0; i < event.results.length; i += 1) {
        const result = event.results[i];
        const piece = result[0]?.transcript || '';
        if (result.isFinal) {
          finalText += piece;
        } else {
          interimText += piece;
        }
      }

      if (finalText.trim()) {
        setTranscript(finalText.trim());
        setInterimTranscript('');
      } else {
        setInterimTranscript(interimText.trim());
      }
    };

    recognition.onerror = (event) => {
      setIsListening(false);
      if (
        event.error === 'not-allowed' ||
        event.error === 'service-not-allowed'
      ) {
        setErrorType('permission-denied');
      } else if (event.error === 'no-speech') {
        setErrorType('no-speech');
      } else if (event.error !== 'aborted') {
        setErrorType('generic');
      }
    };

    recognition.onend = () => {
      setIsListening(false);
    };

    recognitionRef.current = recognition;

    try {
      recognition.start();
    } catch {
      setIsListening(false);
      setErrorType('generic');
    }
  }, [SpeechRecognition, language]);

  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.abort();
      }
    };
  }, []);

  return {
    isSupported,
    isListening,
    transcript,
    interimTranscript,
    errorType,
    setTranscript,
    startListening,
    stopListening,
    resetTranscript,
  };
}
