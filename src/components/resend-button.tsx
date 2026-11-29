const ResendButton = ({
  label,
  isPending,
  remainingSeconds,
}: {
  label: string;
  isPending: boolean;
  remainingSeconds: number;
}) => {
  const isCoolingDown = remainingSeconds > 0;

  return (
    <button
      type="submit"
      disabled={isPending || isCoolingDown}
      className="action-button action-button-primary w-full px-4 py-3 text-base"
    >
      {isPending
        ? 'Requesting link…'
        : isCoolingDown
          ? `Resend in ${remainingSeconds}s`
          : label}
    </button>
  );
};

export default ResendButton;
