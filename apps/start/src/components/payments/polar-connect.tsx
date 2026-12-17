import {
  type IPaymentConnection,
  zPaymentConnectInput,
} from '@flarepanel/core/modules/payment-connections/payment-connections.constants';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Link } from '@tanstack/react-router';
import {
  ArrowRightIcon,
  CreditCardIcon,
  ExternalLinkIcon,
  InfoIcon,
  Loader2Icon,
  RefreshCwIcon,
  TriangleAlertIcon,
} from 'lucide-react';
import { useEffect, useId, useState } from 'react';
import { toast } from 'sonner';
import { PaymentMatchGuide } from './payment-match-guide';
import {
  matchedPaymentsText,
  PAYMENTS_DOCS_URL,
  paymentNotices,
  paymentSyncSummary,
} from './payment-summary';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAppParams } from '@/hooks/use-app-params';
import { handleError, useTRPC } from '@/integrations/trpc/react';
import { showConfirm } from '@/modals';
import { formatTimeAgoOrDateTime } from '@/utils/date';

const POLAR_URL = 'https://polar.sh/dashboard';
const SYNC_POLL_MS = 2000;
/** Stop showing a sync as running after this; it goes on in the background. */
const SYNC_WAIT_MAX_MS = 60_000;
const PROVIDER = 'polar';

/** Connect Polar with a read-only token; payments sync every hour. */
export function PolarConnectCard({
  projectId,
  connection,
}: {
  projectId: string;
  connection: IPaymentConnection | null;
}) {
  const [editing, setEditing] = useState(false);

  return (
    <div className="max-w-screen-md space-y-4">
      <div className="card overflow-hidden">
        <div className="flex items-center justify-between gap-2 border-b px-4 py-3">
          <h3 className="flex items-center gap-2 font-medium text-sm">
            <CreditCardIcon className="size-4 text-muted-foreground" />
            Polar
            {connection && <Badge variant="success">Connected</Badge>}
          </h3>
          <a
            className="flex items-center gap-1 text-muted-foreground text-xs hover:text-foreground"
            href={PAYMENTS_DOCS_URL}
            rel="noopener noreferrer"
            target="_blank"
          >
            How it works
            <ExternalLinkIcon className="size-3" />
          </a>
        </div>
        <div className="p-4">
          {connection && !editing ? (
            <ConnectedView
              connection={connection}
              onEdit={() => setEditing(true)}
              projectId={projectId}
            />
          ) : (
            <ConnectForm
              onCancel={connection ? () => setEditing(false) : undefined}
              onDone={() => setEditing(false)}
              projectId={projectId}
            />
          )}
        </div>
      </div>
      {connection && !editing && <PaymentMatchGuide connection={connection} />}
    </div>
  );
}

function ConnectedView({
  projectId,
  connection,
  onEdit,
}: {
  projectId: string;
  connection: IPaymentConnection;
  onEdit: () => void;
}) {
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const { organizationId } = useAppParams();
  const syncedAt = connection.lastSyncedAt
    ? new Date(connection.lastSyncedAt).getTime()
    : 0;
  /** The last sync seen when "Sync now" was clicked; null when idle. */
  const [waitingSince, setWaitingSince] = useState<number | null>(null);
  const waiting =
    !connection.lastSyncedAt ||
    (waitingSince !== null && syncedAt <= waitingSince);
  const refresh = () =>
    queryClient.invalidateQueries(
      trpc.paymentConnections.getSetup.pathFilter()
    );

  // Poll until the sync that is under way has finished.
  useEffect(() => {
    if (!waiting) {
      setWaitingSince(null);
      return;
    }
    const filter = trpc.paymentConnections.getSetup.pathFilter();
    const poll = setInterval(
      () => queryClient.invalidateQueries(filter),
      SYNC_POLL_MS
    );
    const stop = setTimeout(() => {
      clearInterval(poll);
      setWaitingSince(null);
    }, SYNC_WAIT_MAX_MS);
    return () => {
      clearInterval(poll);
      clearTimeout(stop);
    };
  }, [waiting, queryClient, trpc]);

  const syncNow = useMutation(
    trpc.paymentConnections.syncNow.mutationOptions({
      onMutate: () => setWaitingSince(syncedAt),
      onError(error) {
        setWaitingSince(null);
        handleError(error);
      },
    })
  );
  const disconnect = useMutation(
    trpc.paymentConnections.disconnect.mutationOptions({
      onSuccess() {
        toast.success('Polar disconnected', {
          description:
            'Payments already recorded stay. Delete the token in Polar too.',
        });
        refresh();
      },
      onError: handleError,
    })
  );
  const summary = paymentSyncSummary(connection);

  return (
    <div className="space-y-3 text-sm">
      <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-1.5">
        <dt className="text-muted-foreground">Payments</dt>
        <dd className="tabular-nums">
          {connection.lastSyncedAt ? connection.paymentCount : '–'}
        </dd>
        <dt className="text-muted-foreground">Source known</dt>
        <dd className="tabular-nums">{matchedPaymentsText(connection)}</dd>
        <dt className="text-muted-foreground">Token</dt>
        <dd className="tabular-nums">····{connection.tokenHint}</dd>
        <dt className="text-muted-foreground">Last sync</dt>
        <dd aria-live="polite">
          {waiting ? (
            <span className="flex items-center gap-1.5">
              <Loader2Icon className="size-3.5 animate-spin text-muted-foreground" />
              {connection.lastSyncedAt
                ? 'Checking for new payments'
                : 'Reading the last 12 months'}
            </span>
          ) : (
            <>
              {connection.lastSyncedAt &&
                `${formatTimeAgoOrDateTime(new Date(connection.lastSyncedAt))} · `}
              <span
                className={
                  summary.tone === 'error' ? 'text-destructive' : undefined
                }
              >
                {summary.text}
              </span>
            </>
          )}
        </dd>
      </dl>
      {connection.lastSyncError && (
        <p className="flex items-start gap-2 rounded-md border border-destructive/40 bg-destructive/5 p-2 text-xs">
          <TriangleAlertIcon className="mt-0.5 size-3.5 shrink-0 text-destructive" />
          <span className="break-words">{connection.lastSyncError}</span>
        </p>
      )}
      {paymentNotices(connection).map((notice) => (
        <p
          className="flex items-start gap-2 rounded-md border p-2 text-muted-foreground text-xs"
          key={notice}
        >
          <InfoIcon className="mt-0.5 size-3.5 shrink-0" />
          <span>{notice}</span>
        </p>
      ))}
      <p className="text-muted-foreground text-xs">
        Synced every hour. Amounts are after discounts and before tax. If your
        code also calls <code>op.revenue()</code> for these payments, remove it,
        or they count twice.
      </p>
      <div className="flex flex-wrap items-center gap-2">
        <Button
          disabled={waiting}
          icon={RefreshCwIcon}
          onClick={() => syncNow.mutate({ projectId, provider: PROVIDER })}
          size="sm"
          variant="outline"
        >
          Sync now
        </Button>
        <Button onClick={onEdit} size="sm" variant="outline">
          Change token
        </Button>
        <Button
          loading={disconnect.isPending}
          onClick={() =>
            showConfirm({
              title: 'Disconnect Polar?',
              text: 'New payments stop coming in. Payments already recorded stay.',
              onConfirm: () =>
                disconnect.mutate({ projectId, provider: PROVIDER }),
            })
          }
          size="sm"
          variant="ghost"
        >
          Disconnect
        </Button>
        {connection.paymentCount > 0 && (
          <Link
            className="ml-auto flex items-center gap-1 text-muted-foreground text-xs hover:text-foreground"
            params={{ organizationId, projectId }}
            // The first sync reads 12 months, so show them all.
            search={{ range: '12m' } as never}
            to="/$organizationId/$projectId"
          >
            See revenue by source
            <ArrowRightIcon className="size-3" />
          </Link>
        )}
      </div>
    </div>
  );
}

function ConnectForm({
  projectId,
  onCancel,
  onDone,
}: {
  projectId: string;
  onCancel?: () => void;
  onDone: () => void;
}) {
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const tokenId = useId();
  const errorId = useId();
  const [token, setToken] = useState('');
  const [formatError, setFormatError] = useState<string | null>(null);
  const connect = useMutation(
    trpc.paymentConnections.connect.mutationOptions({
      onSuccess() {
        toast.success('Polar connected');
        setToken('');
        queryClient.invalidateQueries(
          trpc.paymentConnections.getSetup.pathFilter()
        );
        onDone();
      },
    })
  );
  const trimmed = token.trim();
  const error = formatError ?? connect.error?.message ?? null;

  return (
    <form
      className="space-y-4 text-sm"
      onSubmit={(event) => {
        event.preventDefault();
        const valid = zPaymentConnectInput.shape.token.safeParse(trimmed);
        if (!valid.success) {
          setFormatError(
            valid.error.issues[0]?.message ?? 'Check the token and try again.'
          );
          return;
        }
        connect.mutate({ projectId, provider: PROVIDER, token: valid.data });
      }}
    >
      <p className="text-muted-foreground">
        See which sources, pages and countries bring paying customers.
      </p>
      <ol className="list-decimal space-y-1 pl-5 text-muted-foreground">
        <li>
          Open{' '}
          <a
            className="underline underline-offset-2 hover:text-foreground"
            href={POLAR_URL}
            rel="noopener noreferrer"
            target="_blank"
          >
            Polar
          </a>{' '}
          and go to your organization’s settings.
        </li>
        <li>
          Create an access token with only{' '}
          <strong className="text-foreground">orders:read</strong> and{' '}
          <strong className="text-foreground">refunds:read</strong>.
        </li>
        <li>Paste it here.</li>
      </ol>
      <div className="space-y-1.5">
        <Label htmlFor={tokenId}>Organization access token</Label>
        <Input
          aria-describedby={error ? errorId : undefined}
          aria-invalid={Boolean(error)}
          autoComplete="off"
          id={tokenId}
          onChange={(event) => {
            setToken(event.target.value);
            setFormatError(null);
            connect.reset();
          }}
          placeholder="polar_oat_…"
          spellCheck={false}
          type="password"
          value={token}
        />
        {error && (
          <p className="text-destructive text-xs" id={errorId} role="alert">
            {error}
          </p>
        )}
        <p className="text-muted-foreground text-xs">
          Stored encrypted. With only these two scopes it can read, not move
          money.
        </p>
      </div>
      <div className="flex gap-2">
        <Button disabled={!trimmed} loading={connect.isPending} type="submit">
          Connect
        </Button>
        {onCancel && (
          <Button onClick={onCancel} type="button" variant="ghost">
            Cancel
          </Button>
        )}
      </div>
    </form>
  );
}
