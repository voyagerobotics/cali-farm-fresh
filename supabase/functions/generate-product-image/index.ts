import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { corsHeaders, requireAdmin } from "../_shared/auth.ts";

serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const auth = await requireAdmin(req);
    if (!auth.ok) return auth.response;

    const GEMINI_API_KEY = Deno.env.get("GEMINI_API_KEY")?.trim();
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY")?.trim();
    if (!GEMINI_API_KEY && !LOVABLE_API_KEY) {
      throw new Error("GEMINI_API_KEY is not configured");
    }

    const { productName, productDescription, imageIndex } = await req.json();

    if (!productName) {
      throw new Error("Product name is required");
    }

    // Create varied prompts for each image
    const prompts = [
      `Professional product photography of ${productName}, fresh organic ${productDescription || productName}, on a rustic wooden surface with natural lighting, high quality food photography, clean background, vibrant colors, ultra detailed, 4k`,
      `Top-down flat lay view of ${productName}, ${productDescription || productName}, arranged beautifully on a white marble surface, surrounded by natural elements like leaves, professional food styling, bright natural lighting, 4k quality`,
      `Close-up macro shot of ${productName}, showing texture and freshness, ${productDescription || productName}, studio lighting, shallow depth of field, premium organic produce photography, 4k ultra HD`,
    ];

    const promptIndex = imageIndex !== undefined ? imageIndex % 3 : 0;
    const prompt = prompts[promptIndex];

    console.log(`Generating image ${promptIndex + 1} for ${productName}`);

    let rawBase64: string | null = null;
    let imageContentType = "image/png";

    if (GEMINI_API_KEY) {
      const response = await fetch(
        "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-image:generateContent",
        {
          method: "POST",
          headers: {
            "x-goog-api-key": GEMINI_API_KEY,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: { responseModalities: ["IMAGE", "TEXT"] },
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
        if (response.status === 402) {
          return new Response(
            JSON.stringify({ error: "Gemini API credits are depleted. Please check billing in Google AI Studio." }),
            { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } },
          );
        }
        const errorText = await response.text();
        console.error("Gemini API error:", response.status, errorText);
        throw new Error(`Gemini API error: ${response.status}`);
      }

      const data = await response.json();
      const imagePart = data.candidates?.[0]?.content?.parts?.find(
        (part: { inlineData?: { data?: string; mimeType?: string } }) => Boolean(part.inlineData?.data),
      );
      rawBase64 = imagePart?.inlineData?.data ?? null;
      if (imagePart?.inlineData?.mimeType) {
        imageContentType = imagePart.inlineData.mimeType;
      }
    } else {
      const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${LOVABLE_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "google/gemini-2.5-flash-image-preview",
          messages: [{ role: "user", content: prompt }],
          modalities: ["image", "text"],
        }),
      });

      if (!response.ok) {
        if (response.status === 429) {
          return new Response(
            JSON.stringify({ error: "Rate limit exceeded. Please try again in a few moments." }),
            { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } },
          );
        }
        if (response.status === 402) {
          return new Response(
            JSON.stringify({ error: "API credits exhausted. Please add credits to continue." }),
            { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } },
          );
        }
        const errorText = await response.text();
        console.error("AI gateway error:", response.status, errorText);
        throw new Error(`AI gateway error: ${response.status}`);
      }

      const data = await response.json();
      const imageDataUrl: string | undefined = data.choices?.[0]?.message?.images?.[0]?.image_url?.url;
      if (imageDataUrl) {
        rawBase64 = imageDataUrl.replace(/^data:image\/\w+;base64,/, "");
      }
    }

    if (!rawBase64) {
      throw new Error("No image generated");
    }

    const supabase = auth.adminClient;

    // Convert base64 to binary
    const binaryData = Uint8Array.from(atob(rawBase64), (c) => c.charCodeAt(0));

    // Generate unique filename
    const timestamp = Date.now();
    const sanitizedName = productName.toLowerCase().replace(/[^a-z0-9]/g, "-");
    const ext = imageContentType === "image/jpeg" ? "jpg" : imageContentType === "image/webp" ? "webp" : "png";
    const fileName = `ai-generated/${sanitizedName}-${imageIndex || 0}-${timestamp}.${ext}`;

    const { data: uploadData, error: uploadError } = await supabase.storage
      .from("product-images")
      .upload(fileName, binaryData, {
        contentType: imageContentType,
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
