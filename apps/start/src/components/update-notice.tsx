import { useQuery } from '@tanstack/react-query';
import { ArrowUpCircleIcon, XIcon } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useAppContext } from '@/hooks/use-app-context';
import { useTRPC } from '@/integrations/trpc/react';

const DISMISSED_KEY = 'update-notice-dismissed';
const HOUR_MS = 60 * 60 * 1000;

/** Self-hosted: tells owners and admins that a newer version is out. */
export function UpdateNotice() {
  const trpc = useTRPC();
  const { isSelfHosted, isDemo } = useAppContext();
  const { data: update } = useQuery({
    ...trpc.misc.update.queryOptions(),
    enabled: isSelfHosted && !isDemo,
    staleTime: HOUR_MS,
  });
  // Null until mounted, so the first client render matches the server's.
  const [dismissed, setDismissed] = useState<string | null>(null);
  useEffect(() => {
    try {
      setDismissed(localStorage.getItem(DISMISSED_KEY) ?? '');
    } catch {
      setDismissed('');
    }
  }, []);

  if (!update || dismissed === null || dismissed === update.version) {
    return null;
  }

  const dismiss = () => {
    setDismissed(update.version);
    try {
      localStorage.setItem(DISMISSED_KEY, update.version);
    } catch {
      // Private windows can refuse storage: hidden until the next load.
    }
  };

  return (
    <div className="mx-3 mb-2 flex items-center gap-2 rounded-md border border-border bg-def-100 py-1.5 pr-1 pl-2 text-xs">
      <ArrowUpCircleIcon className="size-4 shrink-0 text-muted-foreground" />
      <a
        className="min-w-0 flex-1 truncate font-medium hover:underline"
        href={update.url}
        rel="noopener noreferrer"
        target="_blank"
      >
        Version {update.version} is available
      </a>
      <button
        aria-label="Hide this note"
        className="flex size-6 items-center justify-center rounded text-muted-foreground transition-colors hover:bg-def-200 hover:text-foreground"
        onClick={dismiss}
        type="button"
      >
        <XIcon className="size-3.5" />
      </button>
    </div>
  );
}
