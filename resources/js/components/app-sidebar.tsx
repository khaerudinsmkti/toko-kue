import { Link } from '@inertiajs/react';
import {
    CakeSlice,
    ExternalLink,
    LayoutGrid,
    ShoppingBag,
    SlidersHorizontal,
} from 'lucide-react';
import AppLogo from '@/components/app-logo';
import { NavFooter } from '@/components/nav-footer';
import { NavMain } from '@/components/nav-main';
import { NavUser } from '@/components/nav-user';
import {
    Sidebar,
    SidebarContent,
    SidebarFooter,
    SidebarHeader,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
} from '@/components/ui/sidebar';
import { dashboard, home } from '@/routes';
import { index as adminCakesIndex } from '@/routes/admin/cakes';
import { index as adminOrdersIndex } from '@/routes/admin/orders';
import { edit as adminStoreSettingsEdit } from '@/routes/admin/store-settings';
import type { NavItem } from '@/types';

const mainNavItems: NavItem[] = [
    {
        title: 'Dashboard',
        href: dashboard(),
        icon: LayoutGrid,
    },
    {
        title: 'Pesanan',
        href: adminOrdersIndex(),
        icon: ShoppingBag,
    },
    {
        title: 'Katalog Kue',
        href: adminCakesIndex(),
        icon: CakeSlice,
    },
    {
        title: 'Tampilan & Toko',
        href: adminStoreSettingsEdit(),
        icon: SlidersHorizontal,
    },
];

const footerNavItems: NavItem[] = [
    {
        title: 'Lihat Website Toko',
        href: home().url,
        icon: ExternalLink,
    },
];

export function AppSidebar() {
    return (
        <Sidebar collapsible="icon" variant="inset">
            <SidebarHeader>
                <SidebarMenu>
                    <SidebarMenuItem>
                        <SidebarMenuButton size="lg" asChild>
                            <Link href={dashboard()} prefetch>
                                <AppLogo />
                            </Link>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                </SidebarMenu>
            </SidebarHeader>

            <SidebarContent>
                <NavMain items={mainNavItems} />
            </SidebarContent>

            <SidebarFooter>
                <NavFooter items={footerNavItems} className="mt-auto" />
                <NavUser />
            </SidebarFooter>
        </Sidebar>
    );
}
