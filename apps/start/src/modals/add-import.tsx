import type {
  IAmplitudeImportConfig,
  IImportConfig,
  IMatomoImportConfig,
  IMixpanelImportConfig,
  IOpenPanelImportConfig,
  IPlausibleImportConfig,
  IUmamiImportConfig,
} from '@flarepanel/core/modules/import/import.constants';
import {
  OPENPANEL_CLOUD_API_URL,
  zAmplitudeImportConfig,
  zMatomoImportConfig,
  zMixpanelImportConfig,
  zOpenPanelImportConfig,
  zPlausibleImportConfig,
  zUmamiImportConfig,
} from '@flarepanel/core/modules/import/import.constants';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { format, parseISO } from 'date-fns';
import { CalendarIcon } from 'lucide-react';
import { useFieldArray, useForm } from 'react-hook-form';
import { toast } from 'sonner';
import type { z } from 'zod';
import { popModal, pushModal } from '.';
import { ModalContent, ModalHeader } from './Modal/Container';
import { InputWithLabel, WithLabel } from '@/components/forms/input-with-label';
import { ProjectMapper } from '@/components/project-mapper';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useAppParams } from '@/hooks/use-app-params';
import { useTRPC } from '@/integrations/trpc/react';
import { cn } from '@/lib/utils';

type Provider = IImportConfig['provider'];

interface AddImportProps {
  provider: Provider;
  name: string;
  types: ('file' | 'api')[];
}

type UmamiFormData = z.infer<typeof zUmamiImportConfig>;
type MixpanelFormData = z.infer<typeof zMixpanelImportConfig>;
type AmplitudeFormData = z.infer<typeof zAmplitudeImportConfig>;

interface ImportFormProps<T extends IImportConfig> {
  onSubmit: (config: T) => void;
  isPending: boolean;
}

function DateRangeField({
  from,
  to,
  error,
  onChange,
}: {
  from: string;
  to: string;
  error?: string;
  onChange: (range: { from: string; to: string }) => void;
}) {
  const picked = Boolean(from && to);
  return (
    <WithLabel
      error={error}
      info={picked ? undefined : 'Select the date range for importing data'}
      label="Date Range"
    >
      <Button
        className={cn(
          'w-full justify-start text-left font-normal',
          !picked && 'text-muted-foreground'
        )}
        onClick={() =>
          pushModal('DateRangerPicker', {
            startDate: from ? parseISO(from) : undefined,
            endDate: to ? parseISO(to) : undefined,
            onChange: ({ startDate, endDate }) =>
              onChange({
                from: format(startDate, 'yyyy-MM-dd'),
                to: format(endDate, 'yyyy-MM-dd'),
              }),
          })
        }
        type="button"
        variant="outline"
      >
        <CalendarIcon className="mr-2 h-4 w-4" />
        {picked
          ? `${format(parseISO(from), 'LLL dd, y')} - ${format(parseISO(to), 'LLL dd, y')}`
          : 'Pick a date range'}
      </Button>
    </WithLabel>
  );
}

function FormActions({ isPending }: { isPending: boolean }) {
  return (
    <div className="flex justify-between">
      <Button onClick={() => popModal()} type="button" variant="outline">
        Cancel
      </Button>
      <Button disabled={isPending} type="submit">
        {isPending ? 'Starting...' : 'Start Import'}
      </Button>
    </div>
  );
}

function OpenPanelImport({
  onSubmit,
  isPending,
}: ImportFormProps<IOpenPanelImportConfig>) {
  const form = useForm<IOpenPanelImportConfig>({
    resolver: zodResolver(zOpenPanelImportConfig),
    defaultValues: {
      provider: 'openpanel',
      type: 'api',
      apiUrl: OPENPANEL_CLOUD_API_URL,
      clientId: '',
      clientSecret: '',
      projectId: '',
      from: '',
      to: '',
    },
  });
  const { errors } = form.formState;

  return (
    <form className="space-y-4" onSubmit={form.handleSubmit(onSubmit)}>
      <div className="space-y-4 py-4">
        <InputWithLabel
          error={errors.apiUrl?.message}
          info="Self-hosted OpenPanel: enter the address of its API. It must be reachable from the internet."
          label="API URL"
          placeholder={OPENPANEL_CLOUD_API_URL}
          {...form.register('apiUrl')}
        />
        <InputWithLabel
          error={errors.projectId?.message}
          info="In OpenPanel under the project's Settings."
          label="Project ID"
          placeholder="Your OpenPanel project ID"
          {...form.register('projectId')}
        />
        <InputWithLabel
          error={errors.clientId?.message}
          info="Create a client of type read in OpenPanel under Settings → Clients."
          label="Client ID"
          placeholder="Your OpenPanel client ID"
          {...form.register('clientId')}
        />
        <InputWithLabel
          error={errors.clientSecret?.message}
          label="Client Secret"
          placeholder="Your OpenPanel client secret"
          type="password"
          {...form.register('clientSecret')}
        />
        <DateRangeField
          error={errors.from?.message ?? errors.to?.message}
          from={form.watch('from')}
          onChange={({ from, to }) => {
            form.setValue('from', from);
            form.setValue('to', to, { shouldValidate: true });
          }}
          to={form.watch('to')}
        />
      </div>
      <FormActions isPending={isPending} />
    </form>
  );
}

function MatomoImport({
  onSubmit,
  isPending,
}: ImportFormProps<IMatomoImportConfig>) {
  const form = useForm<IMatomoImportConfig>({
    resolver: zodResolver(zMatomoImportConfig),
    defaultValues: {
      provider: 'matomo',
      type: 'api',
      apiUrl: '',
      token: '',
      siteId: '',
      from: '',
      to: '',
    },
  });
  const { errors } = form.formState;

  return (
    <form className="space-y-4" onSubmit={form.handleSubmit(onSubmit)}>
      <div className="space-y-4 py-4">
        <InputWithLabel
          error={errors.apiUrl?.message}
          info="The address you open Matomo at. It must be reachable from the internet."
          label="Matomo URL"
          placeholder="https://matomo.example.com"
          {...form.register('apiUrl')}
        />
        <InputWithLabel
          error={errors.siteId?.message}
          info="In Matomo under Administration → Websites → Manage."
          label="Site ID"
          placeholder="1"
          {...form.register('siteId')}
        />
        <InputWithLabel
          error={errors.token?.message}
          info="Create one in Matomo under Administration → Personal → Security. View access to the site is enough."
          label="Auth Token"
          placeholder="Your Matomo auth token"
          type="password"
          {...form.register('token')}
        />
        <DateRangeField
          error={errors.from?.message ?? errors.to?.message}
          from={form.watch('from')}
          onChange={({ from, to }) => {
            form.setValue('from', from);
            form.setValue('to', to, { shouldValidate: true });
          }}
          to={form.watch('to')}
        />
      </div>
      <FormActions isPending={isPending} />
    </form>
  );
}

function PlausibleImport({
  onSubmit,
  isPending,
}: ImportFormProps<IPlausibleImportConfig>) {
  const form = useForm<IPlausibleImportConfig>({
    resolver: zodResolver(zPlausibleImportConfig),
    defaultValues: { provider: 'plausible', type: 'file', fileUrl: '' },
  });

  return (
    <form className="space-y-4" onSubmit={form.handleSubmit(onSubmit)}>
      <div className="space-y-4 py-4">
        <InputWithLabel
          error={form.formState.errors.fileUrl?.message}
          info="A publicly accessible URL to the ZIP file from Plausible: Site Settings → Imports & Exports → Export."
          label="File URL"
          placeholder="https://example.com/plausible-export.zip"
          {...form.register('fileUrl')}
        />
        <p className="text-muted-foreground text-sm">
          Plausible exports daily totals, not single visits. Your daily numbers
          and their split by page, source, country and device are kept. Reports
          that combine two of these, such as pages by country, are estimates for
          the imported days.
        </p>
      </div>
      <FormActions isPending={isPending} />
    </form>
  );
}

interface UmamiImportProps {
  onSubmit: (config: IUmamiImportConfig) => void;
  isPending: boolean;
  organizationId: string;
}

function UmamiImport({
  onSubmit,
  isPending,
  organizationId,
}: UmamiImportProps) {
  const trpc = useTRPC();
  const { data: projects = [] } = useQuery(
    trpc.project.list.queryOptions({
      organizationId,
    })
  );

  const form = useForm<UmamiFormData>({
    resolver: zodResolver(zUmamiImportConfig),
    defaultValues: {
      provider: 'umami',
      type: 'file',
      fileUrl: '',
      projectMapper: [],
    },
  });

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: 'projectMapper',
  });

  const handleSubmit = form.handleSubmit((data) => {
    onSubmit(data);
  });

  return (
    <form className="space-y-4" onSubmit={handleSubmit}>
      <div className="space-y-4 py-4">
        <InputWithLabel
          error={form.formState.errors.fileUrl?.message}
          info="Provide a publicly accessible URL to your exported CSV file."
          label="File URL"
          placeholder="https://example.com/export.csv"
          {...form.register('fileUrl')}
        />

        <ProjectMapper
          append={append}
          fields={fields}
          projects={projects}
          register={form.register}
          remove={remove}
          setValue={form.setValue}
          watch={form.watch}
        />
        {form.formState.errors.projectMapper && (
          <p className="text-destructive text-sm" data-slot="field-error">
            Fill in both sides of every mapping.
          </p>
        )}
      </div>

      <div className="flex justify-between">
        <Button onClick={() => popModal()} type="button" variant="outline">
          Cancel
        </Button>
        <Button disabled={isPending} type="submit">
          {isPending ? 'Starting...' : 'Start Import'}
        </Button>
      </div>
    </form>
  );
}

interface MixpanelImportProps {
  onSubmit: (config: IMixpanelImportConfig) => void;
  isPending: boolean;
  organizationId: string;
}

function MixpanelImport({ onSubmit, isPending }: MixpanelImportProps) {
  const form = useForm<MixpanelFormData>({
    resolver: zodResolver(zMixpanelImportConfig),
    defaultValues: {
      provider: 'mixpanel',
      type: 'api',
      serviceAccount: '',
      serviceSecret: '',
      projectId: '',
      from: '',
      to: '',
    },
  });

  const handleSubmit = form.handleSubmit((data) => {
    onSubmit(data);
  });

  return (
    <form className="space-y-4" onSubmit={handleSubmit}>
      <div className="space-y-4 py-4">
        <InputWithLabel
          error={form.formState.errors.serviceAccount?.message}
          label="Service Account"
          placeholder="Eg. xxx.xxx.mp-service-account"
          {...form.register('serviceAccount')}
        />

        <InputWithLabel
          error={form.formState.errors.serviceSecret?.message}
          label="Service Secret"
          placeholder="Your Mixpanel service secret"
          type="password"
          {...form.register('serviceSecret')}
        />

        <InputWithLabel
          error={form.formState.errors.projectId?.message}
          label="Project ID"
          placeholder="Your Mixpanel project ID"
          {...form.register('projectId')}
        />

        <DateRangeField
          error={
            form.formState.errors.from?.message ??
            form.formState.errors.to?.message
          }
          from={form.watch('from')}
          onChange={({ from, to }) => {
            form.setValue('from', from);
            form.setValue('to', to, { shouldValidate: true });
          }}
          to={form.watch('to')}
        />

        <InputWithLabel
          error={form.formState.errors.mapScreenViewProperty?.message}
          info="Leave empty if not applicable"
          label="Screen View Property"
          placeholder="Enter the name of the property that contains the screen name"
          {...form.register('mapScreenViewProperty')}
        />

        <WithLabel
          info="Select the Mixpanel data center your project uses"
          label="Data Residency"
        >
          <Select
            onValueChange={(value) =>
              form.setValue('dataResidency', value as 'us' | 'eu' | 'in')
            }
            value={form.watch('dataResidency') ?? 'us'}
          >
            <SelectTrigger className="w-full">
              <SelectValue placeholder="US (default)" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="us">US (default)</SelectItem>
              <SelectItem value="eu">EU</SelectItem>
              <SelectItem value="in">India</SelectItem>
            </SelectContent>
          </Select>
        </WithLabel>
      </div>

      <div className="flex justify-between">
        <Button onClick={() => popModal()} type="button" variant="outline">
          Cancel
        </Button>
        <Button disabled={isPending} type="submit">
          {isPending ? 'Starting...' : 'Start Import'}
        </Button>
      </div>
    </form>
  );
}

interface AmplitudeImportProps {
  onSubmit: (config: IAmplitudeImportConfig) => void;
  isPending: boolean;
  organizationId: string;
}

function AmplitudeImport({ onSubmit, isPending }: AmplitudeImportProps) {
  const form = useForm<AmplitudeFormData>({
    resolver: zodResolver(zAmplitudeImportConfig),
    defaultValues: {
      provider: 'amplitude',
      type: 'api',
      apiKey: '',
      secretKey: '',
      from: '',
      to: '',
    },
  });

  const handleSubmit = form.handleSubmit((data) => {
    onSubmit(data);
  });

  return (
    <form className="space-y-4" onSubmit={handleSubmit}>
      <div className="space-y-4 py-4">
        <InputWithLabel
          error={form.formState.errors.apiKey?.message}
          info="Settings → Projects → General in Amplitude."
          label="API Key"
          placeholder="Your Amplitude API key"
          {...form.register('apiKey')}
        />

        <InputWithLabel
          error={form.formState.errors.secretKey?.message}
          label="Secret Key"
          placeholder="Your Amplitude secret key"
          type="password"
          {...form.register('secretKey')}
        />

        <DateRangeField
          error={
            form.formState.errors.from?.message ??
            form.formState.errors.to?.message
          }
          from={form.watch('from')}
          onChange={({ from, to }) => {
            form.setValue('from', from);
            form.setValue('to', to, { shouldValidate: true });
          }}
          to={form.watch('to')}
        />

        <InputWithLabel
          error={form.formState.errors.mapScreenViewProperty?.message}
          info="Leave empty if not applicable"
          label="Screen View Property"
          placeholder="Enter the name of the property that contains the screen name"
          {...form.register('mapScreenViewProperty')}
        />

        <WithLabel
          info="Select the Amplitude data region your project uses"
          label="Data Residency"
        >
          <Select
            onValueChange={(value) =>
              form.setValue('dataResidency', value as 'us' | 'eu')
            }
            value={form.watch('dataResidency') ?? 'us'}
          >
            <SelectTrigger className="w-full">
              <SelectValue placeholder="US (default)" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="us">US (default)</SelectItem>
              <SelectItem value="eu">EU</SelectItem>
            </SelectContent>
          </Select>
        </WithLabel>
      </div>

      <div className="flex justify-between">
        <Button onClick={() => popModal()} type="button" variant="outline">
          Cancel
        </Button>
        <Button disabled={isPending} type="submit">
          {isPending ? 'Starting...' : 'Start Import'}
        </Button>
      </div>
    </form>
  );
}

export default function AddImport({ provider, name }: AddImportProps) {
  const { projectId, organizationId } = useAppParams();
  const trpc = useTRPC();
  const queryClient = useQueryClient();

  const createImport = useMutation(
    trpc.import.create.mutationOptions({
      onSuccess() {
        toast.success('Import started', {
          description: 'Your data import has been queued for processing.',
        });
        popModal();
        queryClient.invalidateQueries(trpc.import.list.pathFilter());
      },
      onError: (error) => {
        toast.error('Import failed', {
          description: error.message,
        });
      },
    })
  );

  const handleImportSubmit = (config: IImportConfig) => {
    createImport.mutate({
      projectId,
      provider: config.provider,
      config,
    });
  };

  return (
    <ModalContent>
      <ModalHeader title={`Import from ${name}`} />

      {provider === 'openpanel' && (
        <OpenPanelImport
          isPending={createImport.isPending}
          onSubmit={handleImportSubmit}
        />
      )}

      {provider === 'matomo' && (
        <MatomoImport
          isPending={createImport.isPending}
          onSubmit={handleImportSubmit}
        />
      )}

      {provider === 'plausible' && (
        <PlausibleImport
          isPending={createImport.isPending}
          onSubmit={handleImportSubmit}
        />
      )}

      {provider === 'umami' && (
        <UmamiImport
          isPending={createImport.isPending}
          onSubmit={handleImportSubmit}
          organizationId={organizationId}
        />
      )}

      {provider === 'mixpanel' && (
        <MixpanelImport
          isPending={createImport.isPending}
          onSubmit={handleImportSubmit}
          organizationId={organizationId}
        />
      )}

      {provider === 'amplitude' && (
        <AmplitudeImport
          isPending={createImport.isPending}
          onSubmit={handleImportSubmit}
          organizationId={organizationId}
        />
      )}
    </ModalContent>
  );
}
