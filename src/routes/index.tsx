import { createFileRoute } from "@tanstack/react-router";
import { DashboardPage } from "@/views/DashboardPage";

export const Route = createFileRoute("/")({
  component: DashboardPage,
});
