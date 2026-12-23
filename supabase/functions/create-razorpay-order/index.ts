import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { corsHeaders, jsonResponse, requireUser } from "../_shared/auth.ts";

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const auth = await requireUser(req);
    if (!auth.ok) return auth.response;

    const { orderNumber, customerName, customerEmail, customerPhone, preOrderMeta } = await req.json();

    if (!orderNumber || typeof orderNumber !== "string") {
      return jsonResponse({ error: "Order number is required" }, 400);
    }

    let authoritativeAmount = 0;

    if (!orderNumber.startsWith("PRE-")) {
      // For regular storefront orders, always use the authoritative order total from the DB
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
    } else {
      // For pre-orders, derive item pricing strictly from promotional_banners in the DB
      const bannerId = typeof preOrderMeta?.bannerId === "string" ? preOrderMeta.bannerId.trim() : "";
      const quantity = Number(preOrderMeta?.quantity);
      const weightLabel = typeof preOrderMeta?.weightLabel === "string" ? preOrderMeta.weightLabel : null;

      if (!bannerId || !Number.isInteger(quantity) || quantity < 1 || quantity > 100) {
        return jsonResponse({ error: "Valid pre-order banner and quantity are required" }, 400);
      }

      const { data: banner, error: bannerError } = await auth.adminClient
        .from("promotional_banners")
        .select("id, is_active, payment_required, price_per_unit, weight_options")
        .eq("id", bannerId)
        .maybeSingle();

      if (bannerError || !banner || !banner.is_active) {
        return jsonResponse({ error: "Pre-order item not found or inactive" }, 404);
      }
      if (!banner.payment_required) {
        return jsonResponse({ error: "Payment is not required for this pre-order" }, 400);
      }

      const weightOptions = Array.isArray(banner.weight_options) ? banner.weight_options : [];
      let unitPrice = 0;

      if (weightOptions.length > 0) {
        const matched = weightOptions.find(
          (opt: { label?: string; price?: number }) => opt?.label === weightLabel,
        );
        if (!matched || !Number.isFinite(Number(matched.price)) || Number(matched.price) <= 0) {
          return jsonResponse({ error: "Invalid pre-order pack option" }, 400);
        }
        unitPrice = Number(matched.price);
      } else {
        unitPrice = Number(banner.price_per_unit);
      }

      if (!Number.isFinite(unitPrice) || unitPrice <= 0) {
        return jsonResponse({ error: "Pre-order pricing is not configured" }, 400);
      }

      const { data: siteSettings } = await auth.adminClient
        .from("site_settings")
        .select("free_delivery_threshold")
        .eq("id", "default")
        .maybeSingle();

      const freeThreshold = Number(siteSettings?.free_delivery_threshold ?? 399);
      const productTotal = unitPrice * quantity;
      const requestedDelivery = Number(preOrderMeta?.deliveryCharge ?? 0);
      const safeDelivery =
        productTotal >= freeThreshold
          ? 0
          : Number.isFinite(requestedDelivery) && requestedDelivery >= 0
            ? Math.min(requestedDelivery, 2000)
            : 0;

      authoritativeAmount = productTotal + safeDelivery;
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
