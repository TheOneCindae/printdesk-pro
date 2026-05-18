"use client";

import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis } from "recharts";
import { formatINR } from "@/lib/pricing";

const data = [
  { date: "Mon", revenue: 2400 },
  { date: "Tue", revenue: 1398 },
  { date: "Wed", revenue: 9800 },
  { date: "Thu", revenue: 3908 },
  { date: "Fri", revenue: 4800 },
  { date: "Sat", revenue: 3800 },
  { date: "Sun", revenue: 4300 },
];

export function RevenueChart() {
  return (
    <div className="rounded-[28px] bg-[#111111] p-6 flex flex-col h-[400px]">
      <div className="mb-6">
        <h3 className="font-semibold text-white">Revenue Graph</h3>
        <p className="text-sm text-zinc-500 mt-1">Daily income for this week</p>
      </div>
      <div className="flex-1 w-full min-h-0">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 0, right: 0, left: 0, bottom: 0 }}>
            <defs>
              <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#34D399" stopOpacity={0.2} />
                <stop offset="95%" stopColor="#34D399" stopOpacity={0} />
              </linearGradient>
            </defs>
            <XAxis
              dataKey="date"
              axisLine={false}
              tickLine={false}
              tick={{ fill: "#A1A1AA", fontSize: 12 }}
              dy={10}
            />
            <Tooltip
              content={({ active, payload }) => {
                if (active && payload && payload.length) {
                  return (
                    <div className="rounded-xl bg-[#1A1A1A] border border-white/10 p-3 shadow-xl">
                      <p className="text-xs text-zinc-500 mb-1">{payload[0].payload.date}</p>
                      <p className="font-medium text-white">{formatINR(payload[0].value as number)}</p>
                    </div>
                  );
                }
                return null;
              }}
            />
            <Area
              type="monotone"
              dataKey="revenue"
              stroke="#34D399"
              strokeWidth={2}
              fillOpacity={1}
              fill="url(#colorRevenue)"
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
