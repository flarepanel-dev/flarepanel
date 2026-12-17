import type { IPaymentConnection } from '@flarepanel/core/modules/payment-connections/payment-connections.constants';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  CreditCardIcon,
  ExternalLinkIcon,
  InfoIcon,
  RefreshCwIcon,
  TriangleAlertIcon,
} from 'lucide-react';
import { useId, useState } from 'react';
import { toast } from 'sonner';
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
import { handleError, useTRPC } from '@/integrations/trpc/react';
import { formatTimeAgoOrDateTime } from '@/utils/date';

const POLAR_URL = 'https://polar.sh/dashboard';
const SYNC_REFETCH_MS = 10_000;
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
    <div className="card max-w-screen-md overflow-hidden">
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
  const refresh = () =>
    queryClient.invalidateQueries(
      trpc.paymentConnections.getSetup.pathFilter()
    );
  const syncNow = useMutation(
    trpc.paymentConnections.syncNow.mutationOptions({
      onSuccess() {
        toast.success('Sync queued', {
          description: 'New payments show up in a minute or two.',
        });
        setTimeout(refresh, SYNC_REFETCH_MS);
      },
      onError: handleError,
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
        <dd className="tabular-nums">{connection.paymentCount}</dd>
        <dt className="text-muted-foreground">Source known</dt>
        <dd className="tabular-nums">{matchedPaymentsText(connection)}</dd>
        <dt className="text-muted-foreground">Token</dt>
        <dd className="tabular-nums">····{connection.tokenHint}</dd>
        <dt className="text-muted-foreground">Last sync</dt>
        <dd>
          {connection.lastSyncedAt
            ? `${formatTimeAgoOrDateTime(new Date(connection.lastSyncedAt))} · `
            : ''}
          <span
            className={
              summary.tone === 'error' ? 'text-destructive' : undefined
            }
          >
            {summary.text}
          </span>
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
      <div className="flex flex-wrap gap-2">
        <Button
          icon={RefreshCwIcon}
          loading={syncNow.isPending}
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
          onClick={() => disconnect.mutate({ projectId, provider: PROVIDER })}
          size="sm"
          variant="ghost"
        >
          Disconnect
        </Button>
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
  const [token, setToken] = useState('');
  const connect = useMutation(
    trpc.paymentConnections.connect.mutationOptions({
      onSuccess() {
        toast.success('Polar connected', {
          description:
            'The first sync reads the last 12 months. Payments show up in a few minutes.',
        });
        setToken('');
        queryClient.invalidateQueries(
          trpc.paymentConnections.getSetup.pathFilter()
        );
        onDone();
      },
      onError: handleError,
    })
  );
  const trimmed = token.trim();

  return (
    <form
      className="space-y-4 text-sm"
      onSubmit={(event) => {
        event.preventDefault();
        connect.mutate({ projectId, provider: PROVIDER, token: trimmed });
      }}
    >
      <p className="text-muted-foreground">
        See which sources, pages and countries bring paying customers. In{' '}
        <a
          className="underline underline-offset-2 hover:text-foreground"
          href={POLAR_URL}
          rel="noopener noreferrer"
          target="_blank"
        >
          Polar
        </a>
        , open your organization’s settings and create an access token with only{' '}
        <strong>orders:read</strong> and <strong>refunds:read</strong>.
      </p>
      <div className="space-y-1.5">
        <Label htmlFor={tokenId}>Organization access token</Label>
        <Input
          autoComplete="off"
          id={tokenId}
          onChange={(event) => setToken(event.target.value)}
          placeholder="polar_oat_…"
          spellCheck={false}
          type="password"
          value={token}
        />
        <p className="text-muted-foreground text-xs">
          Stored encrypted. It can only read, so it cannot move money.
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
