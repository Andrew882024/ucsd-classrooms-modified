import { useState } from "react";

type WelcomeModalProps = {
  onStartTutorial: () => void;
  onSkip: () => void;
};

function WelcomeModal({
  onStartTutorial,
  onSkip,
}: WelcomeModalProps) {
  const [open, setOpen] = useState(true);

  if (!open) return null;

  function handleSkip() {
    setOpen(false);
    onSkip();
  }

  function handleStart() {
    setOpen(false);
    onStartTutorial();
  }

  return (
    <div className="welcome-overlay">
      <div className="welcome-modal">
        <h2>Welcome to UCSD Empty Classroom Finder!</h2>
        <p>Would you like a quick tutorial?</p>

        <div className="welcome-actions">
          <button
            className="welcome-primary"
            onClick={onStartTutorial}
          >
            Start tutorial
          </button>

          <button
            className="welcome-secondary"
            onClick={onSkip}
          >
            Skip
          </button>
        </div>
      </div>
    </div>
  );
}

type TutorialModalProps = {
  onClose: () => void;
};

/** Tutorial video popup. Falls back to a placeholder if the video can't load. */
export function TutorialModal({ onClose }: TutorialModalProps) {
  const [videoError, setVideoError] = useState(false);

  return (
    <div className="welcome-overlay">
      <div className="welcome-modal tutorial-modal">
        <h2>UCSD Classroom Finder Tutorial</h2>

        {videoError ? (
          <div className="tutorial-placeholder">
            Tutorial video coming soon!
          </div>
        ) : (
          <video
            controls
            autoPlay
            playsInline
            width="100%"
            onError={() => setVideoError(true)}
          >
            <source
              src="/ucsd-classrooms-modified/tutorial.mp4"
              type="video/mp4"
            />
          </video>
        )}

        <div className="welcome-actions">
          <button className="welcome-primary" onClick={onClose}>
            Finish Tutorial
          </button>
        </div>
      </div>
    </div>
  );
}

type HelpProps = {
  showWelcome: boolean;
  showTutorial: boolean;
  /** "? Help" button clicked. */
  onOpenTutorial: () => void;
  /** "Start tutorial" clicked in the welcome popup. */
  onStartTutorial: () => void;
  /** "Skip" clicked in the welcome popup. */
  onSkipWelcome: () => void;
  /** "Finish Tutorial" clicked. */
  onCloseTutorial: () => void;
};

/**
 * Welcome popup on the first visit, the tutorial video, and the floating
 * "? Help" button that reopens it. The page owns the open/closed state.
 */
export function Help({
  showWelcome,
  showTutorial,
  onOpenTutorial,
  onStartTutorial,
  onSkipWelcome,
  onCloseTutorial,
}: HelpProps) {
  return (
    <>
      {!showWelcome && !showTutorial && (
        <button className="tutorial-help-button" onClick={onOpenTutorial}>
          ? Help
        </button>
      )}
      {showWelcome && (
        <WelcomeModal onStartTutorial={onStartTutorial} onSkip={onSkipWelcome} />
      )}
      {showTutorial && <TutorialModal onClose={onCloseTutorial} />}
    </>
  );
}
