import { createFileRoute } from "@tanstack/react-router";
import { PricingPage } from "@/views/PricingPage";

export const Route = createFileRoute("/pricing")({
  component: PricingPage,
});
