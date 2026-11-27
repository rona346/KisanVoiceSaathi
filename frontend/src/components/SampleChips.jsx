export function SampleChips({ title, chips, activeQuestion, onSelectChip }) {
  return (
    <section className="chips-section" aria-label={title}>
      <h2 className="chips-title">{title}</h2>
      <div className="chips-grid">
        {chips.map((chip) => {
          const isSelected = activeQuestion === chip.question;
          return (
            <button
              key={chip.id}
              type="button"
              className={`sample-chip ${isSelected ? 'selected' : ''}`}
              onClick={() => onSelectChip(chip.question)}
            >
              <span className="chip-category">
                <span aria-hidden="true">{chip.icon}</span> {chip.category}
              </span>
              <span className="chip-question">{chip.question}</span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
