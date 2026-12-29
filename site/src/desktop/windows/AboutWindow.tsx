interface AboutWindowProps {
  onLaunchAgreementMachine: () => void;
}

export function AboutWindow({ onLaunchAgreementMachine }: AboutWindowProps) {
  return (
    <div className="about-content">
      <div className="about-header">
        <h1 className="about-name">Pushkar Ambastha</h1>
        <p className="about-role">
          Social RL Lab · Open-weight RL &amp; AI Safety
        </p>
      </div>

      <div className="about-prose">
        <p>
          I study how post-training changes what language models say, especially
          when agreement conflicts with accuracy.
        </p>
        <p>
          My first experiment asks a simple question. What happens when a model
          knows the right answer but the user insists otherwise?
        </p>
        <p>
          From there, I&apos;m exploring KL-regularized reinforcement learning,
          offline RL versus DPO, multi-agent social influence and automated
          red-teaming.
        </p>
      </div>

      <div className="about-actions">
        <button
          type="button"
          className="about-launch-btn"
          onClick={onLaunchAgreementMachine}
        >
          <span>Explore The Agreement Machine</span>
          <span aria-hidden="true">↗</span>
        </button>
      </div>
    </div>
  );
}
