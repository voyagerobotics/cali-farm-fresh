import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { withNetworkRetry, getNetworkErrorMessage } from "@/lib/network-retry";

export interface WeightOption {
  label: string;
  min_weight: number;
  max_weight: number;
  price: number;
  is_hidden?: boolean;
}

export interface PromotionalBanner {
  id: string;
  title: string;
  subtitle: string | null;
  description: string | null;
  product_name: string;
  image_url: string | null;
  badge_text: string | null;
  cta_text: string | null;
  cta_link: string | null;
  background_color: string | null;
  text_color: string | null;
  is_active: boolean;
  display_order: number;
  start_date: string | null;
  end_date: string | null;
  payment_required: boolean;
  price_per_unit: number;
  unit: string;
  weight_options: WeightOption[] | null;
  hide_quantity: boolean;
  created_at: string;
  updated_at: string;
}

export const usePromotionalBanners = (activeOnly: boolean = true) => {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: banners = [], isLoading, refetch } = useQuery({
    queryKey: ["promotional-banners", activeOnly],
    queryFn: async (): Promise<PromotionalBanner[]> => {
      let query = supabase
        .from("promotional_banners" as any)
        .select("*")
        .order("display_order", { ascending: true });

      if (activeOnly) {
        query = query.eq("is_active", true);
      }

      const { data, error } = await query;
      if (error) {
        console.error("Error fetching banners:", error);
        throw error;
      }
      return (data as any) || [];
    },
    staleTime: activeOnly ? 60 * 1000 : 30 * 1000,
    gcTime: 10 * 60 * 1000,
    retry: 1,
  });

  const invalidateBanners = () => queryClient.invalidateQueries({ queryKey: ["promotional-banners"] });

  const createBanner = async (banner: Partial<PromotionalBanner>) => {
    try {
      await withNetworkRetry(async () => {
        const { error } = await supabase
          .from("promotional_banners" as any)
          .insert([banner] as any);
        if (error) throw error;
      });
      toast({ title: "Banner created" });
      invalidateBanners();
      return true;
    } catch (error: any) {
      toast({ title: "Error", description: getNetworkErrorMessage(error, "creating banner"), variant: "destructive" });
      return false;
    }
  };

  const updateBanner = async (id: string, updates: Partial<PromotionalBanner>) => {
    try {
      await withNetworkRetry(async () => {
        const { error } = await supabase
          .from("promotional_banners" as any)
          .update(updates as any)
          .eq("id", id);
        if (error) throw error;
      });

      toast({ title: "Banner updated" });
      invalidateBanners();
      return true;
    } catch (error: any) {
      // Reconcile potential network failure where write succeeded server-side.
      try {
        const verification = await withNetworkRetry(async () => {
          const { data, error: verificationError } = await supabase
            .from("promotional_banners" as any)
            .select("*")
            .eq("id", id)
            .maybeSingle();

          if (verificationError) throw verificationError;
          return data as unknown as PromotionalBanner | null;
        });

        if (verification) {
          const hasAllUpdatedFieldsMatch = Object.entries(updates).every(([key, value]) => {
            if (value === undefined) return true;
            const current = (verification as any)[key];
            return String(current ?? "") === String(value ?? "");
          });

          if (hasAllUpdatedFieldsMatch) {
            toast({
              title: "Banner updated",
              description: "Saved after temporary network issue.",
            });
            invalidateBanners();
            return true;
          }
        }
      } catch (verificationError) {
        console.error("Banner verification after update failure failed:", verificationError);
      }

      toast({ title: "Error", description: getNetworkErrorMessage(error, "updating banner"), variant: "destructive" });
      return false;
    }
  };

  const deleteBanner = async (id: string) => {
    try {
      await withNetworkRetry(async () => {
        const { error } = await supabase
          .from("promotional_banners" as any)
          .delete()
          .eq("id", id);
        if (error) throw error;
      });
      toast({ title: "Banner deleted" });
      invalidateBanners();
      return true;
    } catch (error: any) {
      toast({ title: "Error", description: getNetworkErrorMessage(error, "deleting banner"), variant: "destructive" });
      return false;
    }
  };

  return { banners, isLoading, fetchBanners: refetch, createBanner, updateBanner, deleteBanner };
};
