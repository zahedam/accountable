// TanStack Query hooks for every endpoint.
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "./client";
import { everythingAffectedByChanges, queryKeys, type ListQuery } from "./queryKeys";
import type {
  Activity,
  Contact,
  ContactDetail,
  ContactOption,
  ContactPage,
  Dashboard,
  Deal,
  DeleteImpact,
  Organization,
  OrganizationDetail,
  OrganizationOption,
  OrganizationRow,
  Page,
  PipelineBoard,
} from "./types";

export type RecordKind = "organization" | "contact" | "deal";

const recordPath: Record<RecordKind, string> = {
  organization: "/organizations",
  contact: "/contacts",
  deal: "/deals",
};

function useRefreshAll() {
  const queryClient = useQueryClient();
  return () =>
    Promise.all(everythingAffectedByChanges.map((queryKey) => queryClient.invalidateQueries({ queryKey })));
}

// Lists

export function useOrganizationList(query: ListQuery) {
  return useQuery({
    queryKey: queryKeys.organizationList(query),
    queryFn: () => apiRequest<Page<OrganizationRow>>("/organizations", { query }),
    placeholderData: keepPreviousData,
  });
}

export function useContactList(query: ListQuery) {
  return useQuery({
    queryKey: queryKeys.contactList(query),
    queryFn: () => apiRequest<ContactPage>("/contacts", { query }),
    placeholderData: keepPreviousData,
  });
}

export function useDealList(query: ListQuery) {
  return useQuery({
    queryKey: queryKeys.dealList(query),
    queryFn: () => apiRequest<Page<Deal>>("/deals", { query }),
    placeholderData: keepPreviousData,
  });
}

// Records

export function useOrganization(id: number) {
  return useQuery({
    queryKey: queryKeys.organization(id),
    queryFn: () => apiRequest<OrganizationDetail>(`/organizations/${id}`),
  });
}

export function useContact(id: number) {
  return useQuery({
    queryKey: queryKeys.contact(id),
    queryFn: () => apiRequest<ContactDetail>(`/contacts/${id}`),
  });
}

export function useDeal(id: number) {
  return useQuery({
    queryKey: queryKeys.deal(id),
    queryFn: () => apiRequest<Deal>(`/deals/${id}`),
  });
}

export function useContactTimeline(id: number) {
  return useQuery({
    queryKey: queryKeys.contactTimeline(id),
    queryFn: () => apiRequest<Activity[]>(`/contacts/${id}/timeline`),
  });
}

export function useDealTimeline(id: number) {
  return useQuery({
    queryKey: queryKeys.dealTimeline(id),
    queryFn: () => apiRequest<Activity[]>(`/deals/${id}/timeline`),
  });
}

// Pickers

export function useOrganizationOptions(q: string) {
  return useQuery({
    queryKey: queryKeys.organizationOptions(q),
    queryFn: () => apiRequest<OrganizationOption[]>("/organizations-options", { query: { q } }),
    placeholderData: keepPreviousData,
  });
}

export function useContactOptions(q: string, organizationId: number | null) {
  return useQuery({
    queryKey: queryKeys.contactOptions(q, organizationId),
    queryFn: () =>
      apiRequest<ContactOption[]>("/contacts-options", { query: { q, organization_id: organizationId } }),
    placeholderData: keepPreviousData,
  });
}

export function useIndustries() {
  return useQuery({
    queryKey: queryKeys.industries,
    queryFn: () => apiRequest<string[]>("/industries"),
  });
}

// Saving

export type OrganizationInput = Partial<Pick<Organization, "name" | "website" | "industry" | "notes">>;
export type ContactInput = Partial<
  Pick<Contact, "first_name" | "last_name" | "email" | "phone" | "job_title" | "organization_id" | "status">
>;
export type DealInput = Partial<
  Pick<Deal, "name" | "organization_id" | "main_contact_id" | "stage" | "value_cents" | "probability" | "close_date">
>;
export type ActivityInput = {
  type?: "note" | "call" | "email";
  contact_id?: number | null;
  deal_id?: number | null;
  description?: string;
  occurred_at?: string;
  follow_up_date?: string | null;
  done?: boolean;
};

type InputFor = { organization: OrganizationInput; contact: ContactInput; deal: DealInput };
type RecordFor = { organization: Organization; contact: Contact; deal: Deal };

export function useSaveRecord<K extends RecordKind>(kind: K) {
  const refreshAll = useRefreshAll();
  return useMutation({
    mutationFn: ({ id, input }: { id?: number; input: InputFor[K] }) =>
      id === undefined
        ? apiRequest<RecordFor[K]>(recordPath[kind], { method: "POST", body: input })
        : apiRequest<RecordFor[K]>(`${recordPath[kind]}/${id}`, { method: "PATCH", body: input }),
    onSuccess: () => refreshAll(),
  });
}

export function useDeleteRecord(kind: RecordKind) {
  const refreshAll = useRefreshAll();
  return useMutation({
    mutationFn: (id: number) => apiRequest<void>(`${recordPath[kind]}/${id}`, { method: "DELETE" }),
    onSuccess: () => refreshAll(),
  });
}

export function useDeleteImpact<K extends RecordKind>(kind: K, id: number | null) {
  return useQuery({
    queryKey: queryKeys.deleteImpact(kind, id ?? 0),
    queryFn: () => apiRequest<DeleteImpact[K]>(`${recordPath[kind]}/${id}/delete-impact`),
    enabled: id !== null,
    staleTime: 0,
    gcTime: 0,
  });
}

export function useSaveActivity() {
  const refreshAll = useRefreshAll();
  return useMutation({
    mutationFn: ({ id, input }: { id?: number; input: ActivityInput }) =>
      id === undefined
        ? apiRequest<Activity>("/activities", { method: "POST", body: input })
        : apiRequest<Activity>(`/activities/${id}`, { method: "PATCH", body: input }),
    onSuccess: () => refreshAll(),
  });
}

export function useDeleteActivity() {
  const refreshAll = useRefreshAll();
  return useMutation({
    mutationFn: (id: number) => apiRequest<void>(`/activities/${id}`, { method: "DELETE" }),
    onSuccess: () => refreshAll(),
  });
}

// Pipeline and dashboard

export function usePipeline(closedDays: string) {
  return useQuery({
    queryKey: queryKeys.pipelineBoard(closedDays),
    queryFn: () => apiRequest<PipelineBoard>("/pipeline", { query: { closed_days: closedDays } }),
  });
}

export type MoveInput = { deal_id: number; stage: Deal["stage"]; before_id: number | null; after_id: number | null };

export function moveCard(input: MoveInput): Promise<Deal> {
  return apiRequest<Deal>("/pipeline/move", { method: "POST", body: input });
}

export function useDashboard() {
  return useQuery({
    queryKey: queryKeys.dashboard,
    queryFn: () => apiRequest<Dashboard>("/dashboard"),
    refetchOnMount: "always",
  });
}

export { useRefreshAll };
