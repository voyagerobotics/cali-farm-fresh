import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { withNetworkRetry, getNetworkErrorMessage } from "@/lib/network-retry";

export interface Category {
  id: string;
  slug: string;
  name: string;
  icon: string;
  display_order: number;
  is_hidden: boolean;
  created_at: string;
  updated_at: string;
  subcategories?: Subcategory[];
}

export interface Subcategory {
  id: string;
  slug: string;
  name: string;
  category_id: string;
  display_order: number;
  is_hidden: boolean;
  created_at: string;
  updated_at: string;
}

export const useCategories = (isAdmin: boolean = false) => {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: categories = [], isLoading, refetch } = useQuery({
    queryKey: ["categories", isAdmin],
    queryFn: async (): Promise<Category[]> => {
      const { data, error } = await supabase
        .from("categories")
        .select(`*, subcategories (*)`)
        .order("display_order", { ascending: true });

      if (error) {
        console.error("Error fetching categories:", error);
        toast({ title: "Error", description: "Failed to load categories", variant: "destructive" });
        throw error;
      }

      return (data || []).map((cat) => ({
        ...cat,
        subcategories: (cat.subcategories || []).sort(
          (a: Subcategory, b: Subcategory) => a.display_order - b.display_order
        ),
      }));
    },
    staleTime: isAdmin ? 30 * 1000 : 5 * 60 * 1000,
    gcTime: 15 * 60 * 1000,
    retry: 1,
  });

  const invalidateCategories = () => queryClient.invalidateQueries({ queryKey: ["categories"] });

  const addCategory = async (category: Omit<Category, "id" | "created_at" | "updated_at" | "subcategories">) => {
    try {
      await withNetworkRetry(async () => {
        const { error } = await supabase.from("categories").insert(category);
        if (error) throw error;
      });
      toast({ title: "Category added successfully" });
      invalidateCategories();
      return true;
    } catch (error: any) {
      toast({ title: "Error", description: getNetworkErrorMessage(error, "adding category"), variant: "destructive" });
      return false;
    }
  };

  const updateCategory = async (id: string, updates: Partial<Category>) => {
    try {
      await withNetworkRetry(async () => {
        const { error } = await supabase.from("categories").update(updates).eq("id", id);
        if (error) throw error;
      });
      toast({ title: "Category updated successfully" });
      invalidateCategories();
      return true;
    } catch (error: any) {
      toast({ title: "Error", description: getNetworkErrorMessage(error, "updating category"), variant: "destructive" });
      return false;
    }
  };

  const deleteCategory = async (id: string) => {
    try {
      await withNetworkRetry(async () => {
        const { error } = await supabase.from("categories").delete().eq("id", id);
        if (error) throw error;
      });
      toast({ title: "Category deleted successfully" });
      invalidateCategories();
      return true;
    } catch (error: any) {
      toast({ title: "Error", description: getNetworkErrorMessage(error, "deleting category"), variant: "destructive" });
      return false;
    }
  };

  const toggleCategoryVisibility = async (id: string, is_hidden: boolean) => {
    return updateCategory(id, { is_hidden });
  };

  const addSubcategory = async (subcategory: Omit<Subcategory, "id" | "created_at" | "updated_at">) => {
    try {
      await withNetworkRetry(async () => {
        const { error } = await supabase.from("subcategories").insert(subcategory);
        if (error) throw error;
      });
      toast({ title: "Subcategory added successfully" });
      invalidateCategories();
      return true;
    } catch (error: any) {
      toast({ title: "Error", description: getNetworkErrorMessage(error, "adding subcategory"), variant: "destructive" });
      return false;
    }
  };

  const updateSubcategory = async (id: string, updates: Partial<Subcategory>) => {
    try {
      await withNetworkRetry(async () => {
        const { error } = await supabase.from("subcategories").update(updates).eq("id", id);
        if (error) throw error;
      });
      toast({ title: "Subcategory updated successfully" });
      invalidateCategories();
      return true;
    } catch (error: any) {
      toast({ title: "Error", description: getNetworkErrorMessage(error, "updating subcategory"), variant: "destructive" });
      return false;
    }
  };

  const deleteSubcategory = async (id: string) => {
    try {
      await withNetworkRetry(async () => {
        const { error } = await supabase.from("subcategories").delete().eq("id", id);
        if (error) throw error;
      });
      toast({ title: "Subcategory deleted successfully" });
      invalidateCategories();
      return true;
    } catch (error: any) {
      toast({ title: "Error", description: getNetworkErrorMessage(error, "deleting subcategory"), variant: "destructive" });
      return false;
    }
  };

  const toggleSubcategoryVisibility = async (id: string, is_hidden: boolean) => {
    return updateSubcategory(id, { is_hidden });
  };

  return {
    categories,
    isLoading,
    refetch,
    addCategory,
    updateCategory,
    deleteCategory,
    toggleCategoryVisibility,
    addSubcategory,
    updateSubcategory,
    deleteSubcategory,
    toggleSubcategoryVisibility,
  };
};
