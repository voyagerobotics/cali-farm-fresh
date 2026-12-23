import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

// Store location: 105, Galli No. 3, Wakekar Layout, Ambekar Nagar, Ayodhya Nagar, Nagpur - 440024
// Coordinates: 21.114435, 79.110042
const STORE_COORDINATES = {
  lat: 21.114435,
  lng: 79.110042,
};

interface GeocodingResult {
  lat: number;
  lng: number;
}

interface DistanceResult {
  distanceKm: number;
  durationMinutes: number;
}

const NOMINATIM_HEADERS = {
  "User-Agent": "CaliforniaFarmsIndia/1.0 (https://zomical.com; californiafarmsindia@gmail.com)",
  "Accept-Language": "en",
};

function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

// Geocode pincode using Zippopotam.us (fast & reliable from cloud IPs) + Nominatim + Photon fallbacks
async function geocodePincode(pincode: string): Promise<GeocodingResult | null> {
  // Primary: api.zippopotam.us (no API key or cloud-IP block)
  try {
    const zipRes = await fetch(`https://api.zippopotam.us/in/${encodeURIComponent(pincode)}`);
    if (zipRes.ok) {
      const zipData = await zipRes.json();
      const place = zipData?.places?.[0];
      const lat = Number(place?.latitude);
      const lng = Number(place?.longitude);
      if (Number.isFinite(lat) && Number.isFinite(lng)) {
        return { lat, lng };
      }
    }
  } catch (error) {
    console.error("Zippopotam geocoding error:", error);
  }

  const candidates = [
    `https://nominatim.openstreetmap.org/search?postalcode=${encodeURIComponent(pincode)}&country=India&format=json&limit=1`,
    `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(`${pincode}, India`)}&format=json&limit=1&countrycodes=in`,
  ];

  for (const url of candidates) {
    try {
      const response = await fetch(url, { headers: NOMINATIM_HEADERS });
      if (!response.ok) {
        console.error("Nominatim API error:", response.status, url);
        continue;
      }
      const data = await response.json();
      if (Array.isArray(data) && data.length > 0 && data[0].lat && data[0].lon) {
        return { lat: parseFloat(data[0].lat), lng: parseFloat(data[0].lon) };
      }
    } catch (error) {
      console.error("Nominatim geocoding error:", error);
    }
  }

  // Fallback 1: Photon (Komoot OpenStreetMap geocoder — reliable from cloud IPs)
  try {
    const photonUrl = `https://photon.komoot.io/api/?q=${encodeURIComponent(`${pincode} India`)}&limit=1`;
    const photonRes = await fetch(photonUrl, { headers: NOMINATIM_HEADERS });
    if (photonRes.ok) {
      const photonData = await photonRes.json();
      const coords = photonData?.features?.[0]?.geometry?.coordinates;
      if (Array.isArray(coords) && coords.length >= 2) {
        return { lat: Number(coords[1]), lng: Number(coords[0]) };
      }
    } else {
      console.error("Photon API error:", photonRes.status);
    }
  } catch (error) {
    console.error("Photon geocoding error:", error);
  }

  // Fallback 2: India Post API -> place name -> Photon
  try {
    const postRes = await fetch(`https://api.postalpincode.in/pincode/${encodeURIComponent(pincode)}`);
    if (postRes.ok) {
      const postData = await postRes.json();
      const po = postData?.[0]?.PostOffice?.[0];
      if (po) {
        const placeQuery = [po.Name, po.District, po.State, "India"].filter(Boolean).join(", ");
        const geoRes = await fetch(
          `https://photon.komoot.io/api/?q=${encodeURIComponent(placeQuery)}&limit=1`,
          { headers: NOMINATIM_HEADERS },
        );
        if (geoRes.ok) {
          const geoData = await geoRes.json();
          const coords = geoData?.features?.[0]?.geometry?.coordinates;
          if (Array.isArray(coords) && coords.length >= 2) {
            return { lat: Number(coords[1]), lng: Number(coords[0]) };
          }
        }
      }
    }
  } catch (error) {
    console.error("India Post fallback error:", error);
  }

  console.error("No geocoding results for pincode:", pincode);
  return null;
}

// Calculate driving distance using OSRM (with Haversine fallback)
async function calculateDrivingDistance(
  storeLat: number,
  storeLng: number,
  destLat: number,
  destLng: number
): Promise<DistanceResult | null> {
  try {
    // OSRM expects coordinates as lng,lat
    const url = `https://router.project-osrm.org/route/v1/driving/${storeLng},${storeLat};${destLng},${destLat}?overview=false`;
    
    const response = await fetch(url, {
      headers: NOMINATIM_HEADERS,
    });

    if (response.ok) {
      const data = await response.json();
      if (data.code === "Ok" && data.routes && data.routes.length > 0) {
        const route = data.routes[0];
        return {
          distanceKm: route.distance / 1000, // Convert meters to km
          durationMinutes: route.duration / 60, // Convert seconds to minutes
        };
      }
      console.error("No route found:", data.code);
    } else {
      console.error("OSRM API error:", response.status);
    }
  } catch (error) {
    console.error("Distance calculation error:", error);
  }

  // Fallback road-distance approximation (1.3x straight-line distance)
  const straightKm = haversineKm(storeLat, storeLng, destLat, destLng);
  const approxRoadKm = straightKm * 1.3;
  return {
    distanceKm: approxRoadKm,
    durationMinutes: Math.max(10, Math.round(approxRoadKm * 3)),
  };
}

serve(async (req) => {
  // Handle CORS preflight
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { pincode } = await req.json();

    if (!pincode || typeof pincode !== "string") {
      return new Response(
        JSON.stringify({ error: "Pincode is required", deliveryUnavailable: true }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Clean pincode
    const cleanPincode = pincode.trim().replace(/\s/g, "");
    
    // Validate Indian pincode format (6 digits)
    if (!/^\d{6}$/.test(cleanPincode)) {
      return new Response(
        JSON.stringify({ error: "Invalid pincode format", deliveryUnavailable: true }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    console.log("Calculating delivery distance for pincode:", cleanPincode);

    // Create Supabase client to fetch dynamic settings
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    // Fetch delivery rate from settings
    const { data: settings } = await supabase
      .from("site_settings")
      .select("delivery_rate_per_km")
      .eq("id", "default")
      .single();

    const RATE_PER_KM = settings?.delivery_rate_per_km || 10;
    console.log("Using delivery rate:", RATE_PER_KM, "per km");

    // Step 1: Geocode the customer pincode
    const customerCoords = await geocodePincode(cleanPincode);
    
    if (!customerCoords) {
      console.error("Failed to geocode pincode:", cleanPincode);
      return new Response(
        JSON.stringify({ 
          error: "Could not locate pincode. Delivery unavailable for this area.", 
          deliveryUnavailable: true 
        }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    console.log("Customer coordinates:", customerCoords);

    // Step 2: Calculate driving distance
    const distanceResult = await calculateDrivingDistance(
      STORE_COORDINATES.lat,
      STORE_COORDINATES.lng,
      customerCoords.lat,
      customerCoords.lng
    );

    if (!distanceResult) {
      console.error("Failed to calculate distance for pincode:", cleanPincode);
      return new Response(
        JSON.stringify({ 
          error: "Could not calculate delivery route. Delivery unavailable for this area.", 
          deliveryUnavailable: true 
        }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    console.log("Distance result:", distanceResult);

    // Step 3: Calculate delivery charge dynamically
    const distanceKm = Math.round(distanceResult.distanceKm * 10) / 10; // Round to 1 decimal
    const deliveryCharge = Math.round(distanceKm * RATE_PER_KM);

    // Check if distance is within serviceable range (e.g., max 50 km)
    const MAX_DELIVERY_DISTANCE_KM = 50;
    if (distanceKm > MAX_DELIVERY_DISTANCE_KM) {
      return new Response(
        JSON.stringify({ 
          error: `Delivery not available beyond ${MAX_DELIVERY_DISTANCE_KM} km. Your location is ${distanceKm} km away.`, 
          deliveryUnavailable: true,
          distanceKm,
        }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Free delivery for same pincode as store
    const STORE_PINCODE = "440024";
    const finalCharge = cleanPincode === STORE_PINCODE ? 0 : deliveryCharge;

    return new Response(
      JSON.stringify({
        success: true,
        pincode: cleanPincode,
        distanceKm,
        durationMinutes: Math.round(distanceResult.durationMinutes),
        deliveryCharge: finalCharge,
        ratePerKm: RATE_PER_KM,
        deliveryUnavailable: false,
        coordinates: customerCoords,
      }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );

  } catch (error) {
    console.error("Error in calculate-delivery-distance:", error);
    return new Response(
      JSON.stringify({ 
        error: "Failed to calculate delivery distance", 
        deliveryUnavailable: true 
      }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
