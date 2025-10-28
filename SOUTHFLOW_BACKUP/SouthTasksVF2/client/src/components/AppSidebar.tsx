import * as Icons from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { getAppSections } from "@/lib/api";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";
import { Separator } from "@/components/ui/separator";

export function AppSidebar() {
  const { data: sections = [] } = useQuery({
    queryKey: ["app-sections"],
    queryFn: getAppSections,
  });

  const visibleSections = sections
    .filter((section: any) => section.isVisible)
    .sort((a: any, b: any) => a.displayOrder - b.displayOrder);

  return (
    <Sidebar>
      <SidebarContent>
        <SidebarGroup>
          <div className="px-4 py-4">
            <h1 className="text-2xl font-bold text-white">
              SouthFlows
            </h1>
          </div>
          <SidebarGroupContent>
            <SidebarMenu>
              {visibleSections.map((section: any) => {
                const Icon = (Icons as any)[section.icon] || Icons.HelpCircle;
                return (
                  <div key={section.id}>
                    <SidebarMenuItem>
                      <SidebarMenuButton asChild>
                        <a href={section.url} data-testid={`link-${section.key}`}>
                          {section.customIconUrl ? (
                            <img 
                              src={section.customIconUrl} 
                              alt={section.title} 
                              className="w-5 h-5 object-contain" 
                            />
                          ) : (
                            <Icon className="w-5 h-5" />
                          )}
                          <span>{section.title}</span>
                        </a>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                    {section.hasSeparatorAfter && (
                      <Separator className="my-2" />
                    )}
                  </div>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
    </Sidebar>
  );
}
