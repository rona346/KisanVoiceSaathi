export function AdvisoryCard({
  advisory,
  isLoading,
  error,
  isSpeechSupported,
  isSpeaking,
  speechError,
  copy,
  onRepeat,
  onStopSpeaking,
  onAskAnother,
}) {
  if (isLoading) {
    return (
      <section className="advisory-card loading" aria-live="polite">
        <p className="advisory-status">{copy.advisoryLoading}</p>
      </section>
    );
  }

  if (error) {
    return (
      <section className="advisory-card error" role="alert">
        <p className="advisory-error-text">{copy.advisoryError}</p>
      </section>
    );
  }

  if (!advisory) {
    return null;
  }

  const advisoryTitle =
    copy.advisoryCategories?.[advisory.category] || advisory.title;
  const advisoryDisclaimer = advisory.is_demo_data
    ? copy.demoDisclaimer || advisory.disclaimer
    : advisory.disclaimer;

  const ttsNotice = !isSpeechSupported
    ? copy.ttsUnsupportedMsg
    : speechError === 'no-voice'
      ? copy.ttsNoVoiceMsg
      : speechError === 'synthesis-error'
        ? copy.ttsErrorMsg
        : null;

  return (
    <section className="advisory-card" aria-live="polite">
      <div className="advisory-header">
        <h2 className="advisory-title">{advisoryTitle}</h2>
        <div className="advisory-badges">
          {isSpeaking && (
            <span className="speaking-pill">{copy.stateSpeaking}</span>
          )}
          {advisory.is_demo_data && (
            <span className="demo-badge">{copy.demoBadge}</span>
          )}
        </div>
      </div>

      <p className="advisory-summary">{advisory.summary}</p>

      {Array.isArray(advisory.steps) && advisory.steps.length > 0 && (
        <ol className="advisory-steps">
          {advisory.steps.map((step, index) => (
            <li key={index}>{step}</li>
          ))}
        </ol>
      )}

      <div className="advisory-actions">
        <button
          type="button"
          className="btn-secondary"
          onClick={onRepeat}
          disabled={!isSpeechSupported}
        >
          🔊 {copy.repeatBtn}
        </button>

        {isSpeaking && (
          <button
            type="button"
            className="btn-danger"
            onClick={onStopSpeaking}
          >
            ⏹ {copy.stopAudioBtn}
          </button>
        )}

        <button
          type="button"
          className="btn-primary"
          onClick={onAskAnother}
        >
          {copy.askAnotherBtn}
        </button>
      </div>

      {ttsNotice && (
        <p className="tts-notice" role="status">
          {ttsNotice}
        </p>
      )}

      {advisoryDisclaimer && (
        <p className="advisory-disclaimer">{advisoryDisclaimer}</p>
      )}
    </section>
  );
}
