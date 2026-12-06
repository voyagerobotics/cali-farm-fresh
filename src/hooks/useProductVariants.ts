import { useMemo } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { withNetworkRetry } from "@/lib/network-retry";

export interface ProductVariant {
  id: string;
  product_id: string;
  name: string;
  price: number;
  stock_quantity: number | null;
  is_available: boolean | null;
  display_order: number | null;
  created_at: string;
  updated_at: string;
}

const ALL_VARIANTS_QUERY_KEY = ["product-variants"] as const;

export const useProductVariants = (productId?: string) => {
  const {
    data: allVariants = [],
    isLoading,
    error: queryError,
    refetch,
  } = useQuery({
    queryKey: ALL_VARIANTS_QUERY_KEY,
    queryFn: async (): Promise<ProductVariant[]> => {
      const { data, error } = await supabase
        .from("product_variants")
        .select("*")
        .order("display_order");

      if (error) throw error;
      return data || [];
    },
    staleTime: 60 * 1000,
    gcTime: 10 * 60 * 1000,
    retry: 1,
  });

  const variants = useMemo(
    () => (productId ? allVariants.filter((variant) => variant.product_id === productId) : []),
    [allVariants, productId],
  );

  const error = queryError instanceof Error ? queryError.message : queryError ? String(queryError) : null;

  return { variants, isLoading, error, refetch };
};

export const useVariantMutations = () => {
  const queryClient = useQueryClient();

  const invalidateVariants = () => {
    queryClient.invalidateQueries({ queryKey: ALL_VARIANTS_QUERY_KEY });
  };

  const createVariant = async (variant: {
    product_id: string;
    name: string;
    price: number;
    stock_quantity?: number;
    is_available?: boolean;
    display_order?: number;
  }) => {
    const data = await withNetworkRetry(async () => {
      const { data, error } = await supabase
        .from("product_variants")
        .insert([variant])
        .select()
        .single();

      if (error) throw error;
      return data;
    });
    invalidateVariants();
    return data;
  };

  const updateVariant = async (id: string, updates: Partial<ProductVariant>) => {
    const data = await withNetworkRetry(async () => {
      const { data, error } = await supabase
        .from("product_variants")
        .update(updates)
        .eq("id", id)
        .select()
        .single();

      if (error) throw error;
      return data;
    });
    invalidateVariants();
    return data;
  };

  const deleteVariant = async (id: string) => {
    await withNetworkRetry(async () => {
      const { error } = await supabase
        .from("product_variants")
        .delete()
        .eq("id", id);

      if (error) throw error;
    });
    invalidateVariants();
  };

  const toggleVariantAvailability = async (id: string, isAvailable: boolean) => {
    return updateVariant(id, { is_available: isAvailable });
  };

  return { createVariant, updateVariant, deleteVariant, toggleVariantAvailability };
};

// Helper function to calculate discounted price
export const calculateDiscountedPrice = (
  basePrice: number,
  discountType: string | null,
  discountValue: number | null,
  discountEnabled: boolean | null
): { finalPrice: number; savings: number; discountLabel: string | null } => {
  if (!discountEnabled || !discountType || discountValue === null || discountValue <= 0) {
    return { finalPrice: basePrice, savings: 0, discountLabel: null };
  }

  let finalPrice: number;
  let savings: number;
  let discountLabel: string;

  if (discountType === "percentage") {
    savings = Math.round((basePrice * discountValue) / 100);
    finalPrice = basePrice - savings;
    discountLabel = `${discountValue}% OFF`;
  } else {
    savings = Math.min(discountValue, basePrice);
    finalPrice = basePrice - savings;
    discountLabel = `Save ₹${savings}`;
  }

  return { finalPrice: Math.max(0, finalPrice), savings, discountLabel };
};
