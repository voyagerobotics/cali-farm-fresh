import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { corsHeaders, requireAdmin } from "../_shared/auth.ts";

serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const auth = await requireAdmin(req);
    if (!auth.ok) return auth.response;

    const cloudflareAccountId = Deno.env.get("CLOUDFLARE_ACCOUNT_ID")?.trim();
    const cloudflareApiToken = Deno.env.get("CLOUDFLARE_API_TOKEN")?.trim();
    if (!cloudflareAccountId || !cloudflareApiToken) {
      throw new Error("CLOUDFLARE_ACCOUNT_ID or CLOUDFLARE_API_TOKEN is not configured");
    }

    const { productName, productDescription, imageIndex } = await req.json();

    if (!productName) {
      throw new Error("Product name is required");
    }

    // Create varied prompts for each image
    const prompts = [
      `Professional product photography of ${productName}, fresh organic ${productDescription || productName}, on a rustic wooden surface with natural lighting, high quality food photography, clean background, vibrant colors, ultra detailed`,
      `Top-down flat lay view of ${productName}, ${productDescription || productName}, arranged beautifully on a white marble surface, surrounded by natural elements like leaves, professional food styling, bright natural lighting`,
      `Close-up macro shot of ${productName}, showing texture and freshness, ${productDescription || productName}, studio lighting, shallow depth of field, premium organic produce photography`,
    ];

    const promptIndex = imageIndex !== undefined ? imageIndex % 3 : 0;
    const prompt = prompts[promptIndex];

    console.log(`Generating image ${promptIndex + 1} for ${productName} via Cloudflare Workers AI`);

    const response = await fetch(
      `https://api.cloudflare.com/client/v4/accounts/${cloudflareAccountId}/ai/run/@cf/black-forest-labs/flux-1-schnell`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${cloudflareApiToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          prompt,
          steps: 4,
        }),
      },
    );

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(
          JSON.stringify({ error: "Rate limit exceeded. Please try again in a few moments." }),
          { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } },
        );
      }
      const errorText = await response.text();
      console.error("Cloudflare Workers AI error:", response.status, errorText);
      throw new Error(`Cloudflare Workers AI error: ${response.status}`);
    }

    const data = await response.json();
    const rawBase64: string | null =
      typeof data?.result?.image === "string" && data.result.image.length > 0
        ? data.result.image.replace(/^data:image\/\w+;base64,/, "")
        : null;

    if (!data?.success || !rawBase64) {
      console.error("Unexpected Cloudflare Workers AI payload:", JSON.stringify(data));
      throw new Error("No image generated");
    }

    const supabase = auth.adminClient;

    // Decode base64 JPEG returned by @cf/black-forest-labs/flux-1-schnell
    const binaryData = Uint8Array.from(atob(rawBase64), (c) => c.charCodeAt(0));

    // Generate unique filename
    const timestamp = Date.now();
    const sanitizedName = productName.toLowerCase().replace(/[^a-z0-9]/g, "-");
    const fileName = `ai-generated/${sanitizedName}-${imageIndex || 0}-${timestamp}.jpg`;

    const { data: uploadData, error: uploadError } = await supabase.storage
      .from("product-images")
      .upload(fileName, binaryData, {
        contentType: "image/jpeg",
        upsert: false,
      });

    if (uploadError) {
      console.error("Upload error:", uploadError);
      throw new Error(`Failed to upload image: ${uploadError.message}`);
    }

    // Get public URL
    const { data: publicUrlData } = supabase.storage
      .from("product-images")
      .getPublicUrl(fileName);

    return new Response(
      JSON.stringify({ 
        success: true, 
        imageUrl: publicUrlData.publicUrl,
        imageIndex: imageIndex || 0
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("Error generating image:", error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
