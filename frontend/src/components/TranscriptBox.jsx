export function TranscriptBox({
  transcript,
  interimTranscript,
  isListening,
  isSubmitting,
  copy,
  onChangeTranscript,
  onClear,
  onSubmitQuestion,
}) {
  const displayText = isListening ? interimTranscript || transcript : transcript;
  const hasText = Boolean(displayText.trim());

  return (
    <section className="transcript-card" aria-live="polite">
      <div className="transcript-header">
        <label htmlFor="question-input" className="transcript-title">
          {copy.transcriptTitle}
        </label>
        {isListening && (
          <span className="listening-pill">{copy.listeningLive}</span>
        )}
      </div>

      <div className={`transcript-body ${hasText ? 'has-text' : ''}`}>
        <textarea
          id="question-input"
          className="transcript-textarea"
          rows={3}
          value={displayText}
          onChange={(e) => onChangeTranscript(e.target.value)}
          placeholder={copy.transcriptPlaceholder}
          readOnly={isListening}
          disabled={isSubmitting}
          aria-label={copy.transcriptTitle}
        />
      </div>

      {hasText && !isListening && (
        <div className="transcript-actions">
          <button
            type="button"
            className="btn-secondary"
            onClick={onClear}
            disabled={isSubmitting}
          >
            {copy.clearBtn}
          </button>
          <button
            type="button"
            className="btn-primary"
            onClick={onSubmitQuestion}
            disabled={isSubmitting}
          >
            {copy.processBtn}
          </button>
        </div>
      )}
    </section>
  );
}
