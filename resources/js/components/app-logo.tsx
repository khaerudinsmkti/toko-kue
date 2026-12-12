import { usePage } from '@inertiajs/react';

interface BrandProps {
    name?: string;
    tagline?: string;
    logo?: string | null;
}

export default function AppLogo() {
    const props = usePage().props as { brand?: BrandProps };
    const storeName = props.brand?.name || 'Maison Crème';
    const storeLogo = props.brand?.logo || null;
    const initial = storeName.trim().charAt(0).toUpperCase() || 'M';

    return (
        <>
            {storeLogo ? (
                <div className="flex aspect-square size-9 shrink-0 items-center justify-center overflow-hidden rounded-full border border-white/15 bg-white/95 shadow-xs">
                    <img
                        src={storeLogo}
                        alt={storeName}
                        className="h-full w-full object-cover"
                    />
                </div>
            ) : (
                <div className="flex aspect-square size-9 shrink-0 items-center justify-center rounded-full bg-caramel font-serif text-base font-bold text-white shadow-xs">
                    {initial}
                </div>
            )}
            <div className="ml-1.5 grid flex-1 text-left leading-tight">
                <span className="truncate font-serif text-base font-bold tracking-tight text-sidebar-foreground">
                    {storeName}
                </span>
                <span className="truncate text-[10px] font-medium tracking-[0.14em] text-[#e7b98f] uppercase">
                    Admin Boutique
                </span>
            </div>
        </>
    );
}
