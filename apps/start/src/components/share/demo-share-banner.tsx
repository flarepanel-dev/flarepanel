import { Button } from '@/components/ui/button';
import { useAppContext } from '@/hooks/use-app-context';
import { isDemoShare } from '@/utils/demo-share';
import { trackFunnel } from '@/utils/funnel-tracking';

function StartFree({ placement }: { placement: 'banner' | 'end' }) {
  return (
    <Button asChild size={placement === 'banner' ? 'sm' : 'lg'} variant="cta">
      <a
        href="/onboarding"
        onClick={() => trackFunnel('demo_signup_clicked', { placement })}
      >
        Try it on your site
      </a>
    </Button>
  );
}

function useIsDemo(shareId: string) {
  const { demoShareIds } = useAppContext();
  return isDemoShare(shareId, demoShareIds);
}

/** Above a public share listed in DEMO_SHARE_IDS: the data is made up. */
export function DemoShareBanner({ shareId }: { shareId: string }) {
  if (!useIsDemo(shareId)) {
    return null;
  }
  return (
    <div className="border-b bg-muted/50">
      <div className="row mx-auto max-w-7xl flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-2 text-sm">
        <span className="text-muted-foreground">
          Demo with sample data from a made-up company
        </span>
        <StartFree placement="banner" />
      </div>
    </div>
  );
}

/** Below the same shares, for a visitor who looked at all of it. */
export function DemoShareEnd({ shareId }: { shareId: string }) {
  if (!useIsDemo(shareId)) {
    return null;
  }
  return (
    <section
      aria-labelledby="demo-end-title"
      className="col mx-auto max-w-7xl items-center gap-4 px-4 pt-8 pb-16 text-center"
    >
      <div className="col gap-1">
        <h2 className="font-semibold text-xl" id="demo-end-title">
          See your own numbers here
        </h2>
        <p className="text-muted-foreground">
          Add one script to your site. Free to start, no credit card.
        </p>
      </div>
      <StartFree placement="end" />
    </section>
  );
}
