import { useEffect, useState, useCallback, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import type { Order, OrderStatus, OrderStatusHistory, OrderFailure } from "@/lib/types";
import { calculateActualCostAndProfit } from "@/lib/pricing";
import { toast } from "sonner";

// Helper to check if database error is due to missing columns/tables
function isSchemaCacheError(err: any): boolean {
  if (!err) return false;
  const msg = (err.message || "").toLowerCase();
  return (
    msg.includes("column") ||
    msg.includes("relation") ||
    msg.includes("does not exist") ||
    msg.includes("schema cache") ||
    err.code === "PGRST202" ||
    err.code === "42P01"
  );
}

// JSON metadata helpers for schema fallback
export function parseOrderMetadata(notes: string | null): {
  userNotes: string;
  history: OrderStatusHistory[];
  failures: OrderFailure[];
  extraFields: Partial<Order>;
} {
  if (!notes) return { userNotes: "", history: [], failures: [], extraFields: {} };
  const prefix = "[ERP_METADATA]";
  if (notes.startsWith(prefix)) {
    try {
      const jsonStr = notes.substring(prefix.length);
      const data = JSON.parse(jsonStr);
      return {
        userNotes: data.userNotes || "",
        history: data.history || [],
        failures: data.failures || [],
        extraFields: data.extraFields || {},
      };
    } catch (e) {
      console.error("Failed to parse ERP_METADATA:", e);
    }
  }
  return { userNotes: notes, history: [], failures: [], extraFields: {} };
}

export function encodeOrderMetadata(
  userNotes: string,
  history: OrderStatusHistory[],
  failures: OrderFailure[],
  extraFields: Partial<Order>
): string {
  return `[ERP_METADATA]${JSON.stringify({
    userNotes,
    history,
    failures,
    extraFields,
  })}`;
}

export function useOrders() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [timelineHistory, setTimelineHistory] = useState<Record<string, OrderStatusHistory[]>>({});
  const [orderFailures, setOrderFailures] = useState<Record<string, OrderFailure[]>>({});
  const [loading, setLoading] = useState(true);
  const [flashIds, setFlashIds] = useState<Set<string>>(new Set());
  const [schemaFallbackMode, setSchemaFallbackMode] = useState(false);
  const isFirst = useRef(true);
  const channelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);

  // Normalizes an order from the database, handling fallback parsing if needed
  const normalizeOrder = useCallback((dbRow: any): Order => {
    const { userNotes, history, failures, extraFields } = parseOrderMetadata(dbRow.notes);
    
    const hasNewCols = dbRow.customer_phone !== undefined;
    const hasSuggestedPriceCol = dbRow.suggested_price !== undefined;
    const suggested_price = hasSuggestedPriceCol
      ? Number(dbRow.suggested_price ?? 0)
      : Number(extraFields.suggested_price ?? extraFields.estimated_price ?? dbRow.estimated_price ?? 0);
    const final_price = Number(dbRow.final_price ?? extraFields.final_price ?? dbRow.final_sold_price ?? extraFields.final_sold_price ?? 0);

    const baseOrder: Order = {
      id: dbRow.id,
      created_at: dbRow.created_at,
      updated_at: dbRow.updated_at,
      status: dbRow.status as OrderStatus,
      
      // Mapped columns
      customer_name: dbRow.customer_name,
      customer_phone: hasNewCols ? dbRow.customer_phone : extraFields.customer_phone || "",
      customer_address: hasNewCols ? dbRow.customer_address : extraFields.customer_address || "",
      product_name: hasNewCols ? dbRow.product_name : (dbRow.item_description || extraFields.product_name || "Custom Print"),
      product_description: hasNewCols ? dbRow.product_description : (userNotes || extraFields.product_description || ""),
      stl_file: hasNewCols ? dbRow.stl_file : extraFields.stl_file || "",
      preview_image: hasNewCols ? dbRow.preview_image : extraFields.preview_image || "",
      
      // Financials
      suggested_price,
      final_price,
      estimated_price: suggested_price,
      final_sold_price: final_price,
      estimated_filament_grams: hasNewCols ? Number(dbRow.estimated_filament_grams) : Number(dbRow.filament_grams || extraFields.estimated_filament_grams || 0),
      actual_filament_used: hasNewCols ? Number(dbRow.actual_filament_used) : Number(dbRow.filament_grams || extraFields.actual_filament_used || 0),
      print_time_hours: hasNewCols ? Number(dbRow.print_time_hours) : Number(dbRow.print_hours || extraFields.print_time_hours || 0),
      filament_cost_per_gram: hasNewCols ? Number(dbRow.filament_cost_per_gram) : Number(extraFields.filament_cost_per_gram || 0),
      failure_waste_grams: hasNewCols ? Number(dbRow.failure_waste_grams) : Number(extraFields.failure_waste_grams || 0),
      failure_cost: hasNewCols ? Number(dbRow.failure_cost) : Number(extraFields.failure_cost || 0),
      delivery_charge: hasNewCols ? Number(dbRow.delivery_charge) : Number(extraFields.delivery_charge || 0),
      base_production_cost: hasNewCols ? Number(dbRow.base_production_cost) : Number(extraFields.base_production_cost || 0),
      actual_production_cost: hasNewCols ? Number(dbRow.actual_production_cost) : Number(extraFields.actual_production_cost || 0),
      estimated_profit: hasNewCols ? Number(dbRow.estimated_profit) : Number(extraFields.estimated_profit || 0),
      actual_profit: hasNewCols ? Number(dbRow.actual_profit) : Number(extraFields.actual_profit || 0),
      
      printer_assigned: hasNewCols ? dbRow.printer_assigned : extraFields.printer_assigned || "",
      priority: (hasNewCols ? dbRow.priority : extraFields.priority || "medium") as any,
      
      // Store legacy columns just in case
      item_description: dbRow.item_description,
      type: dbRow.type,
      due_date: dbRow.due_date,
      notes: dbRow.notes,
      filament_grams: dbRow.filament_grams,
      print_hours: dbRow.print_hours,
    };

    return baseOrder;
  }, []);

  const flash = (id: string) => {
    setFlashIds((prev) => new Set(prev).add(id));
    setTimeout(() => {
      setFlashIds((prev) => {
        const n = new Set(prev);
        n.delete(id);
        return n;
      });
    }, 1500);
  };

  const load = useCallback(async () => {
    try {
      setLoading(true);
      const { data: ordersData, error: ordersError } = await supabase
        .from("orders")
        .select("*")
        .order("created_at", { ascending: false });

      if (ordersError) {
        console.error("Failed to load orders:", ordersError);
        toast.error("Failed to load orders.");
        return;
      }

      const parsedOrders = (ordersData || []).map(normalizeOrder);
      setOrders(parsedOrders);

      // Try to load status history and failures from tables
      const { data: historyData, error: historyError } = await (supabase
        .from("order_status_history") as any)
        .select("*")
        .order("timestamp", { ascending: true });

      const { data: failuresData, error: failuresError } = await (supabase
        .from("order_failures") as any)
        .select("*")
        .order("created_at", { ascending: true });

      if (historyError || failuresError) {
        console.warn("Failed to load status history or failures table. Switching to fallback mode.");
        setSchemaFallbackMode(true);
        
        // Extract history and failures from notes fallback
        const histories: Record<string, OrderStatusHistory[]> = {};
        const failures: Record<string, OrderFailure[]> = {};

        (ordersData || []).forEach((row) => {
          const { history, failures: orderFails } = parseOrderMetadata(row.notes);
          histories[row.id] = history;
          failures[row.id] = orderFails;
        });

        setTimelineHistory(histories);
        setOrderFailures(failures);
      } else {
        setSchemaFallbackMode(false);
        const histories: Record<string, OrderStatusHistory[]> = {};
        const failures: Record<string, OrderFailure[]> = {};

        // Group history by order_id
        (historyData || []).forEach((h: any) => {
          if (!histories[h.order_id]) histories[h.order_id] = [];
          histories[h.order_id].push(h);
        });

        // Group failures by order_id
        (failuresData || []).forEach((f: any) => {
          if (!failures[f.order_id]) failures[f.order_id] = [];
          failures[f.order_id].push(f);
        });

        setTimelineHistory(histories);
        setOrderFailures(failures);
      }
    } catch (err) {
      console.error("Unexpected error loading orders:", err);
    } finally {
      setLoading(false);
    }
  }, [normalizeOrder]);

  useEffect(() => {
    if (channelRef.current) {
      supabase.removeChannel(channelRef.current);
      channelRef.current = null;
    }

    const channelName = `orders-realtime-${Math.random().toString(36).substring(7)}`;
    const channel = supabase.channel(channelName);

    channel
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "orders" },
        (payload) => {
          if (payload.eventType === "INSERT") {
            const row = payload.new;
            const normalized = normalizeOrder(row);
            setOrders((prev) =>
              prev.some((o) => o.id === normalized.id) ? prev : [normalized, ...prev]
            );
            if (!isFirst.current) {
              flash(normalized.id);
              toast.success(`New order created for ${normalized.customer_name}`);
            }
          } else if (payload.eventType === "UPDATE") {
            const row = payload.new;
            const normalized = normalizeOrder(row);
            setOrders((prev) => prev.map((o) => (o.id === normalized.id ? normalized : o)));
            flash(normalized.id);
          } else if (payload.eventType === "DELETE") {
            const oldRow = payload.old as { id: string };
            setOrders((prev) => prev.filter((o) => o.id !== oldRow.id));
          }
        }
      )
      .subscribe();

    channelRef.current = channel;
    load();
    isFirst.current = false;

    return () => {
      supabase.removeChannel(channel);
      channelRef.current = null;
    };
  }, [load, normalizeOrder]);

  // Creates a status history event
  const addStatusHistoryEvent = useCallback(
    async (orderId: string, status: OrderStatus, notes?: string, fallbackHistory?: OrderStatusHistory[]) => {
      const historyRecord = {
        order_id: orderId,
        status,
        notes: notes || `Moved to ${status}`,
        operator_name: "Studio Operator",
      };

      if (!schemaFallbackMode && !fallbackHistory) {
        try {
          const { error } = await (supabase.from("order_status_history") as any).insert(historyRecord);
          if (error) throw error;
          
          // Fetch updated history list
          const { data } = await (supabase
            .from("order_status_history") as any)
            .select("*")
            .eq("order_id", orderId)
            .order("timestamp", { ascending: true });
          
          if (data) {
            setTimelineHistory((prev) => ({ ...prev, [orderId]: data as any }));
          }
        } catch (e) {
          console.warn("Failed to write to status history table. Schema might be outdated.");
        }
      } else if (fallbackHistory) {
        // Fallback update
        const newEvent: OrderStatusHistory = {
          id: Math.random().toString(36).substring(7),
          order_id: orderId,
          status,
          notes: notes || `Moved to ${status}`,
          operator_name: "Studio Operator",
          timestamp: new Date().toISOString(),
        };
        const updated = [...fallbackHistory, newEvent];
        setTimelineHistory((prev) => ({ ...prev, [orderId]: updated }));
        return updated;
      }
      return null;
    },
    [schemaFallbackMode]
  );

  const create = useCallback(
    async (input: Partial<Order>) => {
      const orderData: any = {
        customer_name: input.customer_name,
        customer_phone: input.customer_phone,
        customer_address: input.customer_address,
        product_name: input.product_name,
        product_description: input.product_description,
        stl_file: input.stl_file,
        preview_image: input.preview_image,
        suggested_price: input.suggested_price || 0,
        final_price: input.final_price || 0,
        estimated_price: input.suggested_price || input.estimated_price || 0,
        final_sold_price: input.final_price || input.final_sold_price || 0,
        estimated_filament_grams: input.estimated_filament_grams || 0,
        actual_filament_used: input.actual_filament_used || 0,
        print_time_hours: input.print_time_hours || 0,
        filament_cost_per_gram: input.filament_cost_per_gram || 0,
        failure_waste_grams: input.failure_waste_grams || 0,
        failure_cost: input.failure_cost || 0,
        delivery_charge: input.delivery_charge || 0,
        base_production_cost: input.base_production_cost || 0,
        actual_production_cost: input.actual_production_cost || 0,
        estimated_profit: input.estimated_profit || 0,
        actual_profit: input.actual_profit || 0,
        printer_assigned: input.printer_assigned,
        priority: input.priority || "medium",
        status: input.status || "QUOTE_CREATED",
        
        // Legacy column support
        item_description: input.product_name,
        type: "General",
        notes: input.product_description,
        filament_grams: input.estimated_filament_grams || 0,
        print_hours: input.print_time_hours || 0,
      };

      try {
        const { data, error } = await supabase.from("orders").insert(orderData).select().single();
        if (error) throw error;

        toast.success("Order created successfully");
        const normalized = normalizeOrder(data);
        
        // Record initial status
        await addStatusHistoryEvent(normalized.id, normalized.status, "Order created.");
        
        return normalized;
      } catch (err: any) {
        if (isSchemaCacheError(err)) {
          console.warn("Supabase schema cache error, falling back to JSON serialization in notes column");
          
          // Schema is outdated. Encode all new parameters in the legacy 'notes' column.
          const initialHistory: OrderStatusHistory[] = [
            {
              id: Math.random().toString(36).substring(7),
              order_id: "temp",
              status: input.status || "QUOTE_CREATED",
              notes: "Order created.",
              operator_name: "Studio Operator",
              timestamp: new Date().toISOString(),
            },
          ];

          const extraFields = { ...input };
          delete extraFields.customer_name;
          delete extraFields.product_name;
          delete extraFields.status;

          const encodedNotes = encodeOrderMetadata(
            input.product_description || "",
            initialHistory,
            [],
            extraFields
          );

          const fallbackData = {
            customer_name: input.customer_name || "",
            item_description: input.product_name || "Custom Print",
            type: "General",
            status: (input.status || "QUOTE_CREATED") as any,
            notes: encodedNotes,
            filament_grams: input.estimated_filament_grams || 0,
            print_hours: input.print_time_hours || 0,
            final_price: input.final_price || input.final_sold_price || 0,
          };

          const { data, error: fallbackErr } = await supabase
            .from("orders")
            .insert(fallbackData as any)
            .select()
            .single();

          if (fallbackErr) {
            toast.error(fallbackErr.message);
            throw fallbackErr;
          }

          toast.warning("Saved in fallback mode (run migrations in SQL editor to update DB!)");
          setSchemaFallbackMode(true);
          const normalized = normalizeOrder(data);
          
          // Re-map correct order ID on history
          initialHistory[0].order_id = normalized.id;
          setTimelineHistory((prev) => ({ ...prev, [normalized.id]: initialHistory }));
          
          return normalized;
        } else {
          toast.error(err.message);
          throw err;
        }
      }
    },
    [normalizeOrder, addStatusHistoryEvent]
  );

  const updateOrder = useCallback(
    async (id: string, updates: Partial<Order>, historyNotes?: string) => {
      // Find the existing order
      const existing = orders.find((o) => o.id === id);
      if (!existing) return;

      const newStatus = updates.status || existing.status;
      const statusChanged = updates.status && updates.status !== existing.status;

      // Merge values
      const merged = { ...existing, ...updates };

      // Try full column update first
      try {
        const orderData: any = {
          customer_name: merged.customer_name,
          customer_phone: merged.customer_phone,
          customer_address: merged.customer_address,
          product_name: merged.product_name,
          product_description: merged.product_description,
          stl_file: merged.stl_file,
          preview_image: merged.preview_image,
          suggested_price: merged.suggested_price || 0,
          final_price: merged.final_price || 0,
          estimated_price: merged.suggested_price || merged.estimated_price || 0,
          final_sold_price: merged.final_price || merged.final_sold_price || 0,
          estimated_filament_grams: merged.estimated_filament_grams,
          actual_filament_used: merged.actual_filament_used,
          print_time_hours: merged.print_time_hours,
          filament_cost_per_gram: merged.filament_cost_per_gram,
          failure_waste_grams: merged.failure_waste_grams,
          failure_cost: merged.failure_cost,
          delivery_charge: merged.delivery_charge,
          base_production_cost: merged.base_production_cost,
          actual_production_cost: merged.actual_production_cost,
          estimated_profit: merged.estimated_profit,
          actual_profit: merged.actual_profit,
          printer_assigned: merged.printer_assigned,
          priority: merged.priority,
          status: merged.status,
          
          // Update legacy columns
          item_description: merged.product_name,
          notes: merged.product_description,
          filament_grams: merged.estimated_filament_grams,
          print_hours: merged.print_time_hours,
        };

        const { error } = await supabase.from("orders").update(orderData).eq("id", id);
        if (error) throw error;

        // Record status change if updated
        if (statusChanged) {
          await addStatusHistoryEvent(id, newStatus, historyNotes || `Status updated to ${newStatus}`);
        } else if (historyNotes) {
          await addStatusHistoryEvent(id, newStatus, historyNotes);
        }

        toast.success("Order updated successfully");
      } catch (err: any) {
        if (isSchemaCacheError(err) || schemaFallbackMode) {
          // Schema is outdated. Encode all updates into legacy notes column.
          const { history, failures } = parseOrderMetadata(existing.notes || null);

          let updatedHistory = history;
          if (statusChanged) {
            const newEvent: OrderStatusHistory = {
              id: Math.random().toString(36).substring(7),
              order_id: id,
              status: newStatus,
              notes: historyNotes || `Status updated to ${newStatus}`,
              operator_name: "Studio Operator",
              timestamp: new Date().toISOString(),
            };
            updatedHistory = [...history, newEvent];
            setTimelineHistory((prev) => ({ ...prev, [id]: updatedHistory }));
          } else if (historyNotes) {
            const newEvent: OrderStatusHistory = {
              id: Math.random().toString(36).substring(7),
              order_id: id,
              status: newStatus,
              notes: historyNotes,
              operator_name: "Studio Operator",
              timestamp: new Date().toISOString(),
            };
            updatedHistory = [...history, newEvent];
            setTimelineHistory((prev) => ({ ...prev, [id]: updatedHistory }));
          }

          const extraFields: Partial<Order> = {
            customer_phone: merged.customer_phone,
            customer_address: merged.customer_address,
            stl_file: merged.stl_file,
            preview_image: merged.preview_image,
            suggested_price: merged.suggested_price,
            final_price: merged.final_price,
            estimated_price: merged.suggested_price || merged.estimated_price,
            final_sold_price: merged.final_price || merged.final_sold_price,
            estimated_filament_grams: merged.estimated_filament_grams,
            actual_filament_used: merged.actual_filament_used,
            print_time_hours: merged.print_time_hours,
            filament_cost_per_gram: merged.filament_cost_per_gram,
            failure_waste_grams: merged.failure_waste_grams,
            failure_cost: merged.failure_cost,
            delivery_charge: merged.delivery_charge,
            base_production_cost: merged.base_production_cost,
            actual_production_cost: merged.actual_production_cost,
            estimated_profit: merged.estimated_profit,
            actual_profit: merged.actual_profit,
            printer_assigned: merged.printer_assigned,
            priority: merged.priority,
          };

          const encodedNotes = encodeOrderMetadata(
            merged.product_description || "",
            updatedHistory,
            failures,
            extraFields
          );

          const fallbackData = {
            customer_name: merged.customer_name,
            item_description: merged.product_name,
            status: merged.status,
            notes: encodedNotes,
            filament_grams: merged.estimated_filament_grams,
            print_hours: merged.print_time_hours,
            final_price: merged.final_price || merged.final_sold_price || 0,
          };

          const { error: fallbackErr } = await supabase
            .from("orders")
            .update(fallbackData)
            .eq("id", id);

          if (fallbackErr) {
            toast.error(fallbackErr.message);
            throw fallbackErr;
          }

          toast.success("Order updated successfully");
        } else {
          toast.error(err.message);
          throw err;
        }
      }
    },
    [orders, addStatusHistoryEvent, schemaFallbackMode]
  );

  const addFailure = useCallback(
    async (orderId: string, wasteGrams: number, reason: string) => {
      const existing = orders.find((o) => o.id === orderId);
      if (!existing) return;

      const currentFailures = orderFailures[orderId] || [];
      const nextReprint = currentFailures.length + 1;

      // Update financials
      const newFailureWaste = Number(existing.failure_waste_grams) + wasteGrams;
      const newActualFilament = Number(existing.estimated_filament_grams) + newFailureWaste;
      
      const financialParams = {
        base_production_cost: existing.base_production_cost,
        failure_waste_grams: newFailureWaste,
        filament_cost_per_gram: existing.filament_cost_per_gram,
        delivery_charge: existing.delivery_charge,
        final_sold_price: existing.final_price || existing.final_sold_price || 0,
      };

      const pricing = calculateActualCostAndProfit(financialParams);

      const updates: Partial<Order> = {
        failure_waste_grams: newFailureWaste,
        actual_filament_used: newActualFilament,
        failure_cost: pricing.failure_cost,
        actual_production_cost: pricing.actual_production_cost,
        actual_profit: pricing.actual_profit,
      };

      if (!schemaFallbackMode) {
        try {
          // Insert failure record
          const { error } = await (supabase.from("order_failures") as any).insert({
            order_id: orderId,
            waste_grams: wasteGrams,
            failure_reason: reason,
            reprint_number: nextReprint,
          });

          if (error) throw error;

          // Re-fetch failures list
          const { data } = await (supabase
            .from("order_failures") as any)
            .select("*")
            .eq("order_id", orderId)
            .order("created_at", { ascending: true });

          if (data) {
            setOrderFailures((prev) => ({ ...prev, [orderId]: data as any }));
          }

          // Update order status to FAILED automatically if not already set, or just log timeline
          await updateOrder(
            orderId,
            { ...updates, status: "FAILED" },
            `Failed print recorded: ${wasteGrams}g waste. Reason: ${reason} (Reprint #${nextReprint})`
          );
          toast.success("Print failure logged");
        } catch (e) {
          console.warn("Failed to write to failures table. Falling back to JSON.");
        }
      } else {
        // Fallback mode
        const newFail: OrderFailure = {
          id: Math.random().toString(36).substring(7),
          order_id: orderId,
          waste_grams: wasteGrams,
          failure_reason: reason,
          reprint_number: nextReprint,
          created_at: new Date().toISOString(),
        };

        const updatedFailures = [...currentFailures, newFail];
        setOrderFailures((prev) => ({ ...prev, [orderId]: updatedFailures }));

        // Encode updates and new failure array into notes column
        const { history } = parseOrderMetadata(existing.notes || null);

        // Merge updates
        const mergedOrder = { ...existing, ...updates, status: "FAILED" as OrderStatus };
        
        const newHistoryEvent: OrderStatusHistory = {
          id: Math.random().toString(36).substring(7),
          order_id: orderId,
          status: "FAILED",
          notes: `Failed print recorded: ${wasteGrams}g waste. Reason: ${reason} (Reprint #${nextReprint})`,
          operator_name: "Studio Operator",
          timestamp: new Date().toISOString(),
        };
        const updatedHistory = [...history, newHistoryEvent];
        setTimelineHistory((prev) => ({ ...prev, [orderId]: updatedHistory }));

        const extraFields: Partial<Order> = {
          customer_phone: mergedOrder.customer_phone,
          customer_address: mergedOrder.customer_address,
          stl_file: mergedOrder.stl_file,
          preview_image: mergedOrder.preview_image,
          estimated_price: mergedOrder.estimated_price,
          final_sold_price: mergedOrder.final_sold_price,
          estimated_filament_grams: mergedOrder.estimated_filament_grams,
          actual_filament_used: mergedOrder.actual_filament_used,
          print_time_hours: mergedOrder.print_time_hours,
          filament_cost_per_gram: mergedOrder.filament_cost_per_gram,
          failure_waste_grams: mergedOrder.failure_waste_grams,
          failure_cost: mergedOrder.failure_cost,
          delivery_charge: mergedOrder.delivery_charge,
          base_production_cost: mergedOrder.base_production_cost,
          actual_production_cost: mergedOrder.actual_production_cost,
          estimated_profit: mergedOrder.estimated_profit,
          actual_profit: mergedOrder.actual_profit,
          printer_assigned: mergedOrder.printer_assigned,
          priority: mergedOrder.priority,
        };

        const encodedNotes = encodeOrderMetadata(
          mergedOrder.product_description || "",
          updatedHistory,
          updatedFailures,
          extraFields
        );

        const fallbackData = {
          customer_name: mergedOrder.customer_name,
          item_description: mergedOrder.product_name,
          status: "FAILED",
          notes: encodedNotes,
          filament_grams: mergedOrder.estimated_filament_grams,
          print_hours: mergedOrder.print_time_hours,
          final_price: mergedOrder.final_sold_price,
        };

        const { error } = await supabase.from("orders").update(fallbackData).eq("id", orderId);
        if (error) {
          toast.error(error.message);
        } else {
          toast.success("Print failure logged (fallback mode)");
        }
      }
    },
    [orders, orderFailures, updateOrder, schemaFallbackMode]
  );

  const updateStatus = useCallback(
    async (id: string, status: OrderStatus, notes?: string) => {
      await updateOrder(id, { status }, notes);
    },
    [updateOrder]
  );

  const remove = useCallback(
    async (id: string) => {
      const prev = orders;
      setOrders((p) => p.filter((o) => o.id !== id));
      const { error } = await supabase.from("orders").delete().eq("id", id);
      if (error) {
        setOrders(prev);
        toast.error(error.message);
      } else {
        toast.success("Order deleted");
      }
    },
    [orders]
  );

  const markDelivered = useCallback(
    async (id: string) => {
      await updateOrder(id, { status: "DELIVERED" }, "Order marked as delivered to customer");
    },
    [updateOrder]
  );

  const getDeliveredOrders = useCallback(async () => {
    const { data, error } = await supabase
      .from("orders")
      .select("*")
      .eq("status", "DELIVERED")
      .order("updated_at", { ascending: false });
    if (error) throw error;
    return (data || []).map(normalizeOrder);
  }, [normalizeOrder]);

  return {
    orders,
    timelineHistory,
    orderFailures,
    loading,
    create,
    updateOrder,
    updateStatus,
    addFailure,
    addStatusHistoryEvent,
    remove,
    markDelivered,
    getDeliveredOrders,
    flashIds,
    schemaFallbackMode,
  };
}