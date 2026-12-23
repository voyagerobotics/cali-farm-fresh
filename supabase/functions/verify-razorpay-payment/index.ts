import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { corsHeaders, jsonResponse } from "../_shared/auth.ts";

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature, order_number } = await req.json();

    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return jsonResponse({ error: "Missing payment details" }, 400);
    }

    const keyId = Deno.env.get("RAZORPAY_KEY_ID")?.trim();
    const keySecret = Deno.env.get("RAZORPAY_KEY_SECRET")?.trim();

    if (!keySecret) {
      return jsonResponse({ error: "Razorpay configuration missing" }, 500);
    }

    const encoder = new TextEncoder();
    const data = encoder.encode(`${razorpay_order_id}|${razorpay_payment_id}`);
    const cryptoKey = await crypto.subtle.importKey(
      "raw",
      encoder.encode(keySecret),
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["sign"],
    );

    const signature = await crypto.subtle.sign("HMAC", cryptoKey, data);
    const generatedSignature = Array.from(new Uint8Array(signature))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");

    const providedSignature = String(razorpay_signature).toLowerCase();
    let diff = generatedSignature.length ^ providedSignature.length;
    for (let i = 0; i < Math.min(generatedSignature.length, providedSignature.length); i++) {
      diff |= generatedSignature.charCodeAt(i) ^ providedSignature.charCodeAt(i);
    }

    if (diff !== 0) {
      return jsonResponse({ error: "Invalid payment signature", verified: false }, 400);
    }

    if (order_number && !String(order_number).startsWith("PRE-")) {
      const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
      const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
      const supabase = createClient(supabaseUrl, supabaseKey);

      const { data: order } = await supabase
        .from("orders")
        .select("id, total, order_source, delivery_phone, delivery_name")
        .eq("order_number", order_number)
        .maybeSingle();

      // Verify the Razorpay order amount matches the authoritative DB order total
      if (order && keyId) {
        const authToken = btoa(`${keyId}:${keySecret}`);
        const rzpOrderResp = await fetch(`https://api.razorpay.com/v1/orders/${encodeURIComponent(razorpay_order_id)}`, {
          headers: { Authorization: `Basic ${authToken}` },
        });

        if (rzpOrderResp.ok) {
          const rzpOrder = await rzpOrderResp.json();
          const expectedPaise = Math.round(Number(order.total) * 100);
          if (Number(rzpOrder.amount) < expectedPaise || (rzpOrder.receipt && rzpOrder.receipt !== order_number)) {
            return jsonResponse({ error: "Payment amount or receipt mismatch", verified: false }, 400);
          }
        }
      }

      await supabase
        .from("orders")
        .update({
          payment_status: "paid",
          status: "confirmed",
          upi_reference: razorpay_payment_id,
          payment_verified_at: new Date().toISOString(),
        })
        .eq("order_number", order_number);

      if (order && order.order_source !== "whatsapp" && order.delivery_phone) {
        try {
          await fetch(`${supabaseUrl}/functions/v1/send-whatsapp-order-update`, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              apikey: supabaseKey,
              Authorization: `Bearer ${supabaseKey}`,
            },
            body: JSON.stringify({
              orderId: order.id,
              orderNumber: order_number,
              customerName: order.delivery_name,
              phone: order.delivery_phone,
              status: "confirmed",
            }),
          });
        } catch (waError) {
          console.error("WhatsApp confirmation failed:", waError);
        }
      }
    }

    return jsonResponse({
      verified: true,
      payment_id: razorpay_payment_id,
    });
  } catch (error: unknown) {
    console.error("Error verifying payment:", error);
    const message = error instanceof Error ? error.message : "Unknown error";
    return jsonResponse({ error: message, verified: false }, 500);
  }
});
