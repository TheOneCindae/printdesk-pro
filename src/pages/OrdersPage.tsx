import { PageHeader } from "@/components/layout/PageHeader";
import { AddOrderForm } from "@/components/orders/AddOrderForm";

export function OrdersPage() {
  return (
    <>
      <PageHeader
        title="New Order"
        subtitle="Create a new print order."
      />
      <div className="max-w-2xl">
        <AddOrderForm />
      </div>
    </>
  );
}