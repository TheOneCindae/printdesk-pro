import { createFileRoute } from "@tanstack/react-router";
import { QueuePage } from "@/views/QueuePage";

export const Route = createFileRoute("/queue")({
  component: QueuePage,
});
