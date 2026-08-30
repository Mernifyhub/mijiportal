import AgentListTable from "@/components/agent/AgentLishtTable";

export default function ActiveAgentPage( {defaultStatus = "active"} ) {
  return (
    <div className="p-6 bg-gray-100 min-h-screen">
      <AgentListTable defaultStatus={defaultStatus} />
    </div>
  );
}