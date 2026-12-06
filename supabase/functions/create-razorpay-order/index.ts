import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { corsHeaders, jsonResponse, requireUser } from "../_shared/auth.ts";

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const auth = await requireUser(req);
    if (!auth.ok) return auth.response;

    const { amount, orderNumber, customerName, customerEmail, customerPhone } = await req.json();

    if (!orderNumber || typeof orderNumber !== "string") {
      return jsonResponse({ error: "Order number is required" }, 400);
    }

    let authoritativeAmount = Number(amount);

    // For regular storefront orders, always use the authoritative order total from the DB
    if (!orderNumber.startsWith("PRE-")) {
      const { data: order, error: orderError } = await auth.adminClient
        .from("orders")
        .select("id, user_id, total, payment_status")
        .eq("order_number", orderNumber)
        .maybeSingle();

      if (orderError || !order) {
        return jsonResponse({ error: "Order not found" }, 404);
      }
      if (order.user_id !== auth.user.id) {
        return jsonResponse({ error: "Order access denied" }, 403);
      }
      if (order.payment_status === "paid") {
        return jsonResponse({ error: "Order is already paid" }, 400);
      }

      authoritativeAmount = Number(order.total);
    }

    if (!Number.isFinite(authoritativeAmount) || authoritativeAmount <= 0) {
      return jsonResponse({ error: "Valid order amount is required" }, 400);
    }

    const keyId = Deno.env.get("RAZORPAY_KEY_ID");
    const keySecret = Deno.env.get("RAZORPAY_KEY_SECRET");

    if (!keyId || !keySecret) {
      console.error("Razorpay configuration missing - keyId:", !!keyId, "keySecret:", !!keySecret);
      return jsonResponse({ error: "Razorpay configuration missing" }, 500);
    }

    const trimmedKeyId = keyId.trim();
    const trimmedKeySecret = keySecret.trim();
    const authToken = btoa(`${trimmedKeyId}:${trimmedKeySecret}`);

    const razorpayResponse = await fetch("https://api.razorpay.com/v1/orders", {
      method: "POST",
      headers: {
        Authorization: `Basic ${authToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        amount: Math.round(authoritativeAmount * 100),
        currency: "INR",
        receipt: orderNumber,
        notes: {
          customer_name: customerName,
          customer_email: customerEmail,
          customer_phone: customerPhone,
        },
      }),
    });

    if (!razorpayResponse.ok) {
      const errorData = await razorpayResponse.text();
      console.error("Razorpay API error - Status:", razorpayResponse.status, "Response:", errorData);
      return jsonResponse({ error: "Failed to create Razorpay order", details: errorData }, 500);
    }

    const razorpayOrder = await razorpayResponse.json();

    return jsonResponse({
      orderId: razorpayOrder.id,
      amount: razorpayOrder.amount,
      currency: razorpayOrder.currency,
      keyId: trimmedKeyId,
    });
  } catch (error: unknown) {
    console.error("Error creating Razorpay order:", error);
    const message = error instanceof Error ? error.message : "Unknown error";
    return jsonResponse({ error: message }, 500);
  }
});
