// Saving a card move (R52, R53): the board changes at once, the server confirms,
// and on failure the board goes back to how it was, with a message.
import { useQueryClient, type QueryKey } from "@tanstack/react-query";
import { useCallback } from "react";
import { toast } from "sonner";
import { errorMessage } from "../../api/client";
import { moveCard as saveMove } from "../../api/hooks";
import { queryKeys } from "../../api/queryKeys";
import type { Deal, PipelineBoard, PipelineColumn } from "../../api/types";
import { neighboursOf, replaceDeal } from "../../lib/pipeline";

export function usePipelineMove(boardKey: QueryKey, onSaved?: (deal: Deal, previous: Deal | undefined) => void) {
  const queryClient = useQueryClient();

  return useCallback(
    async (columnsAfterMove: PipelineColumn[], dealId: number) => {
      const previousBoard = queryClient.getQueryData<PipelineBoard>(boardKey);
      if (!previousBoard) return;
      const previousDeal = previousBoard.columns.flatMap((column) => column.deals).find((deal) => deal.id === dealId);
      const target = neighboursOf(columnsAfterMove, dealId);

      await queryClient.cancelQueries({ queryKey: queryKeys.pipeline });
      queryClient.setQueryData<PipelineBoard>(boardKey, { ...previousBoard, columns: columnsAfterMove });

      try {
        const saved = await saveMove({ deal_id: dealId, ...target });
        queryClient.setQueryData<PipelineBoard>(boardKey, (current) =>
          current ? { ...current, columns: replaceDeal(current.columns, saved) } : current,
        );
        onSaved?.(saved, previousDeal);
        for (const queryKey of [queryKeys.deals, queryKeys.dashboard, queryKeys.organizations, queryKeys.contacts]) {
          void queryClient.invalidateQueries({ queryKey });
        }
      } catch (error) {
        queryClient.setQueryData<PipelineBoard>(boardKey, previousBoard);
        toast.error(`Couldn't move the card, so it's back where it was. ${errorMessage(error)}`);
      }
    },
    [queryClient, boardKey, onSaved],
  );
}
