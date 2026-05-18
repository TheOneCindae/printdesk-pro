import { createFileRoute } from "@tanstack/react-router";
import { OrdersPage } from "@/views/OrdersPage";

export const Route = createFileRoute("/orders")({
  component: OrdersPage,
});
