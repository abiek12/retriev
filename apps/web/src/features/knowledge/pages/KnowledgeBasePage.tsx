import { Button } from "@/components/ui/button";
import { Tooltip, TooltipTrigger } from "@/components/ui/tooltip";
import { Plus } from "lucide-react";
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { knowledgeKeys, useKnowledgeBases } from "../hooks/useKnowledgeBases";
import { AppPagination } from "@/components/common/AppPagination";
import { KnowledgeCardSkeleton } from "../components/KnowledgeCardSkeleton";
import { KnowledgeResponseDto } from "@repo/shared";
import { KnowledgeFormModal } from "../components/KnowledgeFormModal";
import { KnowledgeDeleteModal } from "../components/KnowledgeDeleteModal";
import { KnowledgeCard } from "../components/KnowledgeCard";

export const KnowledgeBasePage = () => {
  const [knowledgeModalOpen, setKnowledgeModalOpen] = useState(false);
  const [selectedKnowledge, setSelectedKnowledge] =
    useState<KnowledgeResponseDto | null>(null);
  const [knowledgeToDelete, setKnowledgeToDelete] =
    useState<KnowledgeResponseDto | null>(null);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const queryClient = useQueryClient();
  const { data, isLoading, isFetching, isError, refetch } = useKnowledgeBases({
    page,
    limit: pageSize,
  });
  const knowledgeBases = data?.data ?? [];
  const pagination = data?.pagination;

  return (
    <div className="flex min-h-full min-w-0 flex-col lg:h-full lg:min-h-0">
      {/* Header */}
      <div className="mb-4 flex shrink-0 flex-col items-start gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 flex-col gap-2">
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
            Knowledge Bases
          </h1>
          <p className="text-sm text-muted-foreground sm:text-base">
            Organise and manage the knowledge used by your AI agents.
          </p>
        </div>
        <Tooltip>
          <TooltipTrigger
            render={
              <Button
                aria-label="Create a new knowledge source"
                className="cursor-pointer p-5 rounded-sm"
                onClick={() => {
                  setSelectedKnowledge(null);
                  setKnowledgeModalOpen(true);
                }}
              />
            }
          >
            <Plus className="mr-2" />
            <div className="flex items-center justify-center">Create</div>
          </TooltipTrigger>
        </Tooltip>
      </div>

      {/* Knowledge list container */}
      <div className="flex-1 lg:min-h-0 lg:overflow-y-auto lg:pr-4">
        {isError ? (
          <div
            role="alert"
            className="flex min-h-52 flex-col items-center justify-center gap-3 rounded-lg border"
          >
            <p>Failed to load knowledge bases.</p>
            <Button
              variant="outline"
              disabled={isFetching}
              onClick={() => void refetch()}
            >
              Try again
            </Button>
          </div>
        ) : isLoading ? (
          <div
            className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
            aria-busy="true"
            aria-live="polite"
          >
            <span className="sr-only">Loading knowledge bases…</span>
            {Array.from({ length: Math.min(pageSize, 12) }).map((_, index) => (
              <KnowledgeCardSkeleton key={index} />
            ))}
          </div>
        ) : knowledgeBases.length === 0 ? (
          <div className="flex min-h-52 flex-col items-center justify-center gap-2 rounded-lg border border-dashed">
            <p className="font-medium">No knowledge bases found</p>
            <p className="text-sm text-muted-foreground">
              Create your first knowledge source to get started.
            </p>
          </div>
        ) : (
          <div
            aria-busy={isFetching}
            className={`grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 ${isFetching ? "opacity-60" : ""}`}
          >
            {knowledgeBases.map((knowledgeBase) => (
              <KnowledgeCard
                key={knowledgeBase.id}
                knowledgeBase={knowledgeBase}
                onEdit={(knowledgeBase) => {
                  setSelectedKnowledge(knowledgeBase);
                  setKnowledgeModalOpen(true);
                }}
                onDelete={setKnowledgeToDelete}
              />
            ))}
          </div>
        )}
      </div>

      {!isError && pagination && pagination.total > 0 && (
        <div className="mt-4 shrink-0 border-t pt-4 sm:mt-6">
          <AppPagination
            page={page}
            pageSize={pageSize}
            totalPages={pagination.totalPages}
            totalItems={pagination.total}
            onPageChange={setPage}
            onPageSizeChange={(size) => {
              setPageSize(size);
              setPage(1);
            }}
            isFetching={isFetching}
          />
        </div>
      )}

      {knowledgeToDelete && (
        <KnowledgeDeleteModal
          open
          knowledge={knowledgeToDelete}
          onClose={() => setKnowledgeToDelete(null)}
          onDeleted={() => {
            if (knowledgeBases.length === 1 && page > 1) setPage(page - 1);
          }}
        />
      )}

      <KnowledgeFormModal
        open={knowledgeModalOpen}
        selectedKnowledge={selectedKnowledge}
        onClose={() => setKnowledgeModalOpen(false)}
        onSaved={() => {
          if (!selectedKnowledge) setPage(1);
          void queryClient.invalidateQueries({ queryKey: knowledgeKeys.lists });
        }}
      />
    </div>
  );
};
