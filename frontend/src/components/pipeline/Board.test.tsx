// F15: a move shows at once; on a failed save the card goes back and a message shows (R53).
import { QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { toast } from "sonner";
import { createQueryClient } from "../../App";
import type { Deal, PipelineBoard } from "../../api/types";
import { STAGES } from "../../lib/deals";
import { moveCard } from "../../lib/pipeline";
import { usePipelineMove } from "./usePipelineMove";

vi.mock("sonner", () => ({ toast: { error: vi.fn(), success: vi.fn(), custom: vi.fn(), dismiss: vi.fn() } }));

const deal: Deal = {
  id: 1,
  name: "Acme renewal",
  organization_id: 1,
  organization_name: "Acme",
  main_contact_id: null,
  main_contact_name: null,
  stage: "New",
  value_cents: 1_000_000,
  probability: 10,
  expected_revenue_cents: 100_000,
  close_date: "2026-12-31",
  position: 1,
  is_late: false,
  created_at: "",
  updated_at: "",
};

const boardKey = ["pipeline", "90"];
const initialBoard: PipelineBoard = {
  closed_days: "90",
  columns: STAGES.map((stage) => ({ stage, deals: stage === "New" ? [deal] : [], hidden_count: 0 })),
};

function setup(response: () => Promise<Response>) {
  const queryClient = createQueryClient();
  queryClient.setQueryData(boardKey, initialBoard);
  let resolveFetch: (() => void) | null = null;
  vi.stubGlobal(
    "fetch",
    vi.fn(
      () =>
        new Promise<Response>((resolve) => {
          resolveFetch = () => void response().then(resolve);
        }),
    ),
  );
  const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
  const { result } = renderHook(() => usePipelineMove(boardKey), { wrapper });
  return { queryClient, result, release: () => resolveFetch?.() };
}

const stageOfCard = (board: PipelineBoard | undefined) => board?.columns.find((column) => column.deals.length > 0)?.stage;

afterEach(() => vi.unstubAllGlobals());

test("the card moves at once and goes back with a message when the save fails", async () => {
  const { queryClient, result, release } = setup(async () => new Response(JSON.stringify({ detail: "Database is busy" }), { status: 500 }));
  const moved = moveCard(initialBoard.columns, 1, "Negotiation", 0);

  let pending: Promise<void> = Promise.resolve();
  act(() => {
    pending = result.current(moved, 1);
  });
  await waitFor(() => expect(stageOfCard(queryClient.getQueryData(boardKey))).toBe("Negotiation"));
  expect(queryClient.getQueryData<PipelineBoard>(boardKey)!.columns[3].deals[0].probability).toBe(75);

  release();
  await act(() => pending);
  expect(queryClient.getQueryData(boardKey)).toEqual(initialBoard);
  expect(toast.error).toHaveBeenCalledWith(expect.stringContaining("back where it was"));
});

test("on success the board keeps the server's copy of the card", async () => {
  const saved = { ...deal, stage: "Negotiation" as const, probability: 75, expected_revenue_cents: 750_000, position: 4 };
  const { queryClient, result, release } = setup(async () => new Response(JSON.stringify(saved), { status: 200 }));
  let pending: Promise<void> = Promise.resolve();
  act(() => {
    pending = result.current(moveCard(initialBoard.columns, 1, "Negotiation", 0), 1);
  });
  await waitFor(() => expect(fetch).toHaveBeenCalled());
  expect(JSON.parse(String(vi.mocked(fetch).mock.calls[0][1]?.body))).toEqual({
    deal_id: 1,
    stage: "Negotiation",
    before_id: null,
    after_id: null,
  });
  release();
  await act(() => pending);
  expect(queryClient.getQueryData<PipelineBoard>(boardKey)!.columns[3].deals[0].position).toBe(4);
});
