export function WelcomeCard({ title, message }) {
  return (
    <section className="welcome-card" aria-label={title}>
      <div className="welcome-badge">{title}</div>
      <p className="welcome-text">{message}</p>
    </section>
  );
}
