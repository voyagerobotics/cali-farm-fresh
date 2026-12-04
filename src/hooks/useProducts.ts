import { useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { withNetworkRetry } from "@/lib/network-retry";

export interface Product {
  id: string;
  name: string;
  description: string | null;
  price: number;
  unit: string;
  image_url: string | null;
  image_urls: string[] | null;
  category: string | null;
  subcategory: string | null;
  stock_quantity: number | null;
  is_available: boolean | null;
  is_hidden: boolean | null;
  is_bestseller: boolean | null;
  is_fresh_today: boolean | null;
  discount_type: string | null;
  discount_value: number | null;
  discount_enabled: boolean | null;
  created_at: string;
  updated_at: string;
}

export const useProducts = (includeHidden: boolean = false) => {
  const queryClient = useQueryClient();

  const {
    data: products = [],
    isLoading,
    error: queryError,
    refetch,
  } = useQuery({
    queryKey: ["products", includeHidden],
    queryFn: async (): Promise<Product[]> => {
      let query = supabase.from("products").select("*").order("name");

      if (!includeHidden) {
        query = query.eq("is_hidden", false);
      }

      const { data, error } = await query;
      if (error) throw error;
      return data || [];
    },
    staleTime: includeHidden ? 30 * 1000 : 60 * 1000,
    gcTime: 10 * 60 * 1000,
    retry: 1,
  });

  // Subscribe to realtime product updates only in the admin dashboard to avoid opening
  // persistent WebSocket connections for every anonymous storefront visitor.
  useEffect(() => {
    if (!includeHidden) return;

    const channel = supabase
      .channel("products-updates-admin")
      .on("postgres_changes", { event: "*", schema: "public", table: "products" }, () => {
        queryClient.invalidateQueries({ queryKey: ["products"] });
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [includeHidden, queryClient]);

  const error = queryError instanceof Error ? queryError.message : queryError ? String(queryError) : null;

  return { products, isLoading, error, refetch };
};

export const useProductMutations = () => {
  const queryClient = useQueryClient();

  const createProduct = async (product: {
    name: string;
    price: number;
    unit: string;
    description?: string;
    image_url?: string;
    image_urls?: string[];
    category?: string;
    stock_quantity?: number;
    is_available?: boolean;
    is_hidden?: boolean;
  }) => {
    const data = await withNetworkRetry(async () => {
      const { data, error } = await supabase
        .from("products")
        .insert([product])
        .select()
        .single();

      if (error) throw error;
      return data;
    });
    queryClient.invalidateQueries({ queryKey: ["products"] });
    return data;
  };

  const updateProduct = async (id: string, updates: Partial<Product>) => {
    try {
      const data = await withNetworkRetry(async () => {
        const { data, error } = await supabase
          .from("products")
          .update(updates)
          .eq("id", id)
          .select()
          .single();

        if (error) throw error;
        return data;
      });

      if (updates.stock_quantity !== undefined || updates.is_available !== undefined) {
        const product = data;
        let message = "";

        if (updates.is_available === false) {
          message = `${product.name} is now out of stock`;
        } else if (updates.stock_quantity !== undefined && updates.stock_quantity > 0) {
          message = `${product.name} is back in stock! ${updates.stock_quantity} ${product.unit}(s) available`;
        }

        if (message) {
          await supabase.from("stock_notifications").insert([{ product_id: id, message }]);
        }
      }

      queryClient.invalidateQueries({ queryKey: ["products"] });
      return data;
    } catch (error) {
      const { data: verification } = await supabase
        .from("products")
        .select("*")
        .eq("id", id)
        .maybeSingle();

      if (verification) {
        const hasAllUpdatedFieldsMatch = Object.entries(updates).every(([key, value]) => {
          if (value === undefined) return true;
          return String((verification as any)[key] ?? "") === String(value ?? "");
        });

        if (hasAllUpdatedFieldsMatch) {
          queryClient.invalidateQueries({ queryKey: ["products"] });
          return verification;
        }
      }

      throw error;
    }
  };

  const deleteProduct = async (id: string) => {
    await withNetworkRetry(async () => {
      const { error } = await supabase.from("products").delete().eq("id", id);
      if (error) throw error;
    });
    queryClient.invalidateQueries({ queryKey: ["products"] });
  };

  const toggleVisibility = async (id: string, isHidden: boolean) => {
    return updateProduct(id, { is_hidden: isHidden });
  };

  return { createProduct, updateProduct, deleteProduct, toggleVisibility };
};
