import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export type NavLink = {
  id: string;
  label: string;
  link_type: string; // 'scroll' | 'route' | 'external'
  link_value: string;
  display_order: number;
  is_visible: boolean;
  open_in_new_tab: boolean;
};

export const DEFAULT_NAV_LINKS: NavLink[] = [
  { id: "d1", label: "About", link_type: "scroll", link_value: "about", display_order: 1, is_visible: true, open_in_new_tab: false },
  { id: "d2", label: "Products", link_type: "scroll", link_value: "products", display_order: 2, is_visible: true, open_in_new_tab: false },
  { id: "d3", label: "Why Us", link_type: "scroll", link_value: "benefits", display_order: 3, is_visible: true, open_in_new_tab: false },
  { id: "d4", label: "Contact", link_type: "scroll", link_value: "contact", display_order: 5, is_visible: true, open_in_new_tab: false },
];

export const useNavLinks = () => {
  const { data: links = DEFAULT_NAV_LINKS } = useQuery({
    queryKey: ["nav-links"],
    queryFn: async (): Promise<NavLink[]> => {
      const { data, error } = await supabase
        .from("nav_links")
        .select("*")
        .eq("is_visible", true)
        .order("display_order", { ascending: true });

      if (error || !data || data.length === 0) {
        return DEFAULT_NAV_LINKS;
      }
      return data as NavLink[];
    },
    staleTime: 5 * 60 * 1000,
    gcTime: 15 * 60 * 1000,
    retry: 1,
  });

  return links;
};
