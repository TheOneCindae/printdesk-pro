import { formatINR } from "@/lib/pricing";

type Project = {
  id: string | number;
  name: string;
  client: string;
  status: "queued" | "printing" | "completed" | "failed";
  revenue: number;
  time: string;
};

const DUMMY_PROJECTS: Project[] = [
  { id: 1, name: "Darth Vader Helmet", client: "Nikhil", status: "printing", revenue: 1605, time: "20h left" },
  { id: 2, name: "RC Car Chassis", client: "Vikram", status: "queued", revenue: 850, time: "Pending" },
  { id: 3, name: "Architecture Model", client: "Studio V", status: "printing", revenue: 4200, time: "5h left" },
];

export function ActiveProjects() {
  return (
    <div className="rounded-[28px] bg-[#111111] p-6 h-[400px] flex flex-col">
      <div className="mb-6">
        <h3 className="font-semibold text-white">Active Queue</h3>
        <p className="text-sm text-zinc-500 mt-1">Live production jobs</p>
      </div>

      <div className="flex-1 overflow-y-auto space-y-3 pr-2">
        {DUMMY_PROJECTS.map((project) => {
          let statusStyles = "";
          let statusLabel: string = project.status;

          if (project.status === "queued") {
            statusStyles = "bg-yellow-500/10 text-yellow-400";
            statusLabel = "Queued";
          } else if (project.status === "printing") {
            statusStyles = "bg-blue-500/10 text-blue-400";
            statusLabel = "Printing";
          } else if (project.status === "completed") {
            statusStyles = "bg-emerald-500/10 text-emerald-400";
            statusLabel = "Completed";
          } else if (project.status === "failed") {
            statusStyles = "bg-red-500/10 text-red-400";
            statusLabel = "Failed";
          }

          return (
            <div
              key={project.id}
              className="
                rounded-2xl
                bg-[#1A1A1A]
                p-5
                hover:bg-[#222222]
                transition-colors
              "
            >
              <div className="flex items-center justify-between">
                <h3 className="font-medium text-white truncate pr-4">{project.name}</h3>
                <span className={`text-[10px] font-semibold uppercase tracking-wider px-2 py-1 rounded-md shrink-0 ${statusStyles}`}>
                  {statusLabel}
                </span>
              </div>

              <p className="text-sm text-zinc-500 mt-2">
                {project.client}
              </p>

              <div className="mt-4 flex items-center justify-between text-sm">
                <span className="font-medium text-white">{formatINR(project.revenue)}</span>
                <span className="text-zinc-500">{project.time}</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
