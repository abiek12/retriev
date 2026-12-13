import { AgentCard } from "../components/AgentCard";
import { AgentFormModal } from "../components/AgentFormModal";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipTrigger,
  TooltipContent,
} from "@/components/ui/tooltip";
import { Plus } from "lucide-react";
import { AppPagination } from "@/components/common/AppPagination";
import { AgentResponseDto } from "@repo/shared/contracts";
import { AgentCardSkeleton } from "../components/AgentCardSkeleton";
import { AgentDeleteModal } from "../components/AgentDeleteModal";
import { useAgents } from "../hooks/useAgents";
import { useState } from "react";

export const AgentPage = () => {
  const [agentModalOpen, setAgentModalOpen] = useState(false);
  const [selectedAgent, setSelectedAgent] = useState<AgentResponseDto | null>(
    null,
  );
  const [agentDeleteModalOpen, setAgentDeleteModalOpen] = useState(false);
  const [agentToDelete, setAgentToDelete] = useState<AgentResponseDto | null>(
    null,
  );

  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const { data, isLoading, isFetching, isError, error } = useAgents({
    page,
    limit: pageSize,
  });

  const agents = data?.data.data ?? [];
  const totalPages = data?.data.pagination.totalPages ?? 0;
  const totalAgents = data?.data.pagination.total ?? 0;

  const handlePageChange = (nextPage: number) => {
    setPage(nextPage);
  };

  const handlePageSizeChange = (nextPageSize: number) => {
    setPageSize(nextPageSize);
    setPage(1);
  };

  const handleEditAgent = (agent: AgentResponseDto) => {
    setSelectedAgent(agent);
    setAgentModalOpen(true);
  };

  const handleCloseModal = () => {
    setSelectedAgent(null);
    setAgentModalOpen(false);
  };

  const handleDeleteAgent = (agent: AgentResponseDto) => {
    setAgentToDelete(agent);
    setAgentDeleteModalOpen(true);
  };

  return (
    <div className="flex min-h-full min-w-0 flex-col lg:h-full lg:min-h-0">
      {/* Header */}
      <div className="mb-4 flex shrink-0 flex-col items-start gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 flex-col gap-2">
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
            Agents
          </h1>
          <p className="text-sm text-muted-foreground sm:text-base">
            Manage and configure your specialized AI assistants.
          </p>
        </div>

        <Tooltip>
          <TooltipTrigger
            render={
              <Button
                aria-label="Create a new agent"
                className="cursor-pointer p-5 rounded-sm"
                onClick={() => setAgentModalOpen(true)}
              />
            }
          >
            <Plus className="mr-2" />
            <div className="flex items-center justify-center">Create</div>
          </TooltipTrigger>
          <TooltipContent>Create a new agent</TooltipContent>
        </Tooltip>
      </div>

      {/* Agent List */}
      <div className="flex-1 lg:min-h-0 lg:overflow-y-auto lg:pr-4">
        {isError ? (
          <div className="flex min-h-100 items-center justify-center rounded-lg border">
            <div className="text-center">
              <p className="font-medium">Failed to load agents</p>
              <p className="mt-1 text-sm text-muted-foreground">
                {error instanceof Error
                  ? error.message
                  : "Something went wrong."}
              </p>
            </div>
          </div>
        ) : isLoading ? (
          <div
            className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
            aria-busy="true"
            aria-live="polite"
          >
            <span className="sr-only">Loading agents...</span>
            {Array.from({ length: Math.min(pageSize, 12) }).map((_, index) => (
              <AgentCardSkeleton key={index} />
            ))}
          </div>
        ) : agents.length === 0 && !isFetching ? (
          <div className="flex min-h-100 items-center justify-center rounded-lg border border-dashed">
            <div className="text-center">
              <p className="font-medium">No agents found</p>
              <p className="mt-1 text-sm text-muted-foreground">
                Create your first AI agent to get started.
              </p>
            </div>
          </div>
        ) : (
          <div
            className={`grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 ${
              isFetching ? "opacity-60" : ""
            }`}
          >
            {agents.map((agent) => (
              <AgentCard
                key={agent.id}
                agent={agent}
                onEdit={() => handleEditAgent(agent)}
                onDelete={() => handleDeleteAgent(agent)}
              />
            ))}
          </div>
        )}
      </div>

      {/* Pagination */}
      {totalAgents > 0 && (
        <div className="mt-4 shrink-0 border-t pt-4 sm:mt-6">
          <AppPagination
            page={page}
            pageSize={pageSize}
            totalPages={totalPages}
            totalItems={totalAgents}
            onPageChange={handlePageChange}
            onPageSizeChange={handlePageSizeChange}
            isFetching={isFetching}
          />
        </div>
      )}

      {agentModalOpen && (
        <AgentFormModal
          open={agentModalOpen}
          selectedAgent={selectedAgent}
          onClose={handleCloseModal}
        />
      )}

      {agentDeleteModalOpen && (
        <AgentDeleteModal
          open={agentDeleteModalOpen}
          agent={agentToDelete}
          onClose={() => setAgentDeleteModalOpen(false)}
        />
      )}
    </div>
  );
};
