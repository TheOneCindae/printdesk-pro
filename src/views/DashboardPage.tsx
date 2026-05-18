"use client";

import { useEffect, useState } from "react";
import { PageHeader } from "@/components/layout/PageHeader";
import { RevenueStats } from "@/components/dashboard/RevenueStats";
import { PastOrdersTable } from "@/components/dashboard/PastOrdersTable";
import { RevenueChart } from "@/components/dashboard/RevenueChart";
import { ActiveProjects } from "@/components/dashboard/ActiveProjects";
import { useOrders } from "@/hooks/useOrders";
import type { Order } from "@/lib/types";

export function DashboardPage() {
  const { getDeliveredOrders } = useOrders();
  const [deliveredOrders, setDeliveredOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getDeliveredOrders()
      .then(setDeliveredOrders)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [getDeliveredOrders]);

  return (
    <>
      <PageHeader
        title="Revenue Dashboard"
        subtitle="Analytics overview and active production queue."
        actions={
          <button className="rounded-2xl bg-white text-black hover:bg-zinc-200 transition-colors px-5 py-2.5 text-sm font-medium">
            New Project
          </button>
        }
      />
      <div className="space-y-5">
        <RevenueStats orders={deliveredOrders} />

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div className="lg:col-span-2">
            <RevenueChart />
          </div>
          <div>
            <ActiveProjects />
          </div>
        </div>

        <div>
          <h2 className="text-2xl font-semibold mb-6 tracking-tight text-white mt-8">Recent Orders</h2>
          {loading ? (
            <div className="flex items-center justify-center h-32 bg-[#111111] rounded-[28px]">
              <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-emerald-400" />
            </div>
          ) : (
            <PastOrdersTable orders={deliveredOrders} />
          )}
        </div>
      </div>
    </>
  );
}
