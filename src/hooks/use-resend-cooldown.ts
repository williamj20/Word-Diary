import { RESEND_COOLDOWN_SECONDS } from '@/lib/auth-forms';
import { useEffect, useState } from 'react';

export const useResendCooldown = (initialDeadline = 0, initialSeconds = 0) => {
  const [deadline, setDeadline] = useState(initialDeadline);
  const [remainingSeconds, setRemainingSeconds] = useState(initialSeconds);

  const startCooldown = (seconds = RESEND_COOLDOWN_SECONDS) => {
    setDeadline(Date.now() + seconds * 1000);
    setRemainingSeconds(seconds);
  };

  useEffect(() => {
    if (!deadline) {
      return;
    }

    const updateCountdown = () => {
      const seconds = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
      setRemainingSeconds(seconds);
      if (seconds === 0) {
        clearInterval(interval);
      }
    };

    const interval = setInterval(updateCountdown, 1000);
    updateCountdown();
    // Background tabs can pause timers. Recompute from the deadline on return.
    document.addEventListener('visibilitychange', updateCountdown);
    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', updateCountdown);
    };
  }, [deadline]);

  return { deadline, remainingSeconds, startCooldown };
};
