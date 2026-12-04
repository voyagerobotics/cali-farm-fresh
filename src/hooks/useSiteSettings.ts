import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { withNetworkRetry } from "@/lib/network-retry";

export interface SiteSettings {
  show_seasonal_box: boolean;
  seasonal_box_title: string;
  seasonal_box_description: string;
  seasonal_box_price: number;
  seasonal_box_badge: string;
  seasonal_box_button_text: string;
  seasonal_box_button_link: string | null;
  order_days: string[];
  delivery_time_slot: string;
  map_url: string | null;
  free_delivery_threshold: number;
  delivery_rate_per_km: number;
}

const DEFAULT_SITE_SETTINGS: SiteSettings = {
  show_seasonal_box: true,
  seasonal_box_title: "Seasonal Vegetable Box",
  seasonal_box_description: "A curated mix of 5-6 seasonal vegetables, perfect for a week's healthy cooking",
  seasonal_box_price: 299,
  seasonal_box_badge: "Best Value",
  seasonal_box_button_text: "Order Now",
  seasonal_box_button_link: null,
  order_days: ["tuesday", "friday"],
  delivery_time_slot: "12:00 PM - 3:00 PM",
  map_url: "https://maps.app.goo.gl/7yhfzXpd9DizTaNE7",
  free_delivery_threshold: 399,
  delivery_rate_per_km: 10,
};

export const useSiteSettings = () => {
  const queryClient = useQueryClient();

  const { data: settings = DEFAULT_SITE_SETTINGS, isLoading, refetch } = useQuery({
    queryKey: ["site-settings"],
    queryFn: async (): Promise<SiteSettings> => {
      const { data, error } = await supabase
        .from("site_settings")
        .select("*")
        .eq("id", "default")
        .single();

      if (error) {
        console.error("Error fetching site settings:", error);
        throw error;
      }

      return {
        show_seasonal_box: data.show_seasonal_box,
        seasonal_box_title: data.seasonal_box_title,
        seasonal_box_description: data.seasonal_box_description,
        seasonal_box_price: data.seasonal_box_price,
        seasonal_box_badge: data.seasonal_box_badge,
        seasonal_box_button_text: data.seasonal_box_button_text,
        seasonal_box_button_link: data.seasonal_box_button_link,
        order_days: data.order_days,
        delivery_time_slot: data.delivery_time_slot,
        map_url: data.map_url,
        free_delivery_threshold: data.free_delivery_threshold ?? 399,
        delivery_rate_per_km: data.delivery_rate_per_km ?? 10,
      };
    },
    staleTime: 5 * 60 * 1000,
    gcTime: 15 * 60 * 1000,
    retry: 1,
  });

  const updateSettings = async (newSettings: Partial<SiteSettings>) => {
    try {
      await withNetworkRetry(async () => {
        const { error } = await supabase
          .from("site_settings")
          .update(newSettings)
          .eq("id", "default");

        if (error) throw error;
      });

      queryClient.setQueryData<SiteSettings>(["site-settings"], (prev) => ({
        ...(prev ?? DEFAULT_SITE_SETTINGS),
        ...newSettings,
      }));
      queryClient.invalidateQueries({ queryKey: ["site-settings"] });
      return true;
    } catch (error) {
      console.error("Error updating site settings:", error);
      return false;
    }
  };

  return {
    settings,
    isLoading,
    updateSettings,
    refetch,
  };
};
