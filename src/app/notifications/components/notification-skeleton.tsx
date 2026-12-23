const NotificationSkeletonRows = () =>
  Array.from({ length: 3 }, (_, index) => (
    <li
      key={index}
      aria-hidden="true"
      className="flex items-start gap-2 py-4 sm:gap-4"
    >
      <span className="size-11 shrink-0" />
      <div className="min-w-0 flex-1 motion-safe:animate-pulse">
        <div className="mb-1 flex h-[1lh] items-center text-xs">
          <span className="h-2.5 w-36 rounded-full bg-[var(--paper-muted)]" />
        </div>
        <div className="flex h-[1lh] max-w-88 items-center text-base leading-relaxed">
          <span className="h-3.5 w-4/5 rounded-full bg-[var(--paper-muted)]" />
        </div>
      </div>
    </li>
  ));

export default NotificationSkeletonRows;
