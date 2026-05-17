import { createFileRoute } from "@tanstack/react-router";
import { InstagramPage } from "@/views/InstagramPage";

export const Route = createFileRoute("/instagram")({
  component: InstagramPage,
});
