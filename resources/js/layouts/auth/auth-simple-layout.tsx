import { Link, usePage } from '@inertiajs/react';
import { ArrowLeft, Sparkles, Star } from 'lucide-react';
import { home } from '@/routes';
import type { AuthLayoutProps } from '@/types';

interface BrandProps {
    name?: string;
    tagline?: string;
    logo?: string | null;
}

export default function AuthSimpleLayout({
    children,
    title,
    description,
}: AuthLayoutProps) {
    const props = usePage().props as { brand?: BrandProps };
    const storeName = props.brand?.name || 'Maison Crème';
    const tagline = props.brand?.tagline || 'Artisan Patisserie';
    const storeLogo = props.brand?.logo || null;
    const initial = storeName.trim().charAt(0).toUpperCase() || 'M';
    return (
        <div className="grid min-h-svh bg-cream text-espresso lg:grid-cols-12 dark:bg-[#17110f] dark:text-cream">
            {/* Left Editorial Patisserie Showcase (Desktop) */}
            <div className="relative hidden overflow-hidden bg-espresso lg:col-span-6 lg:flex lg:flex-col lg:justify-between lg:p-12 xl:col-span-7">
                <img
                    src="/images/cakes/hero-cake.jpg"
                    alt="Maison Crème Artisan Patisserie"
                    className="absolute inset-0 h-full w-full object-cover opacity-55 transition-transform duration-1000"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#1f1411]/95 via-[#2c1e1a]/45 to-[#1f1411]/65" />

                {/* Top Brand Wordmark */}
                <div className="relative z-10 flex items-center justify-between">
                    <Link
                        href={home()}
                        className="group inline-flex items-center gap-3"
                    >
                        {storeLogo ? (
                            <div className="flex h-11 w-11 items-center justify-center overflow-hidden rounded-full border border-white/25 bg-white shadow-md transition-transform group-hover:scale-105">
                                <img
                                    src={storeLogo}
                                    alt={storeName}
                                    className="h-full w-full object-cover"
                                />
                            </div>
                        ) : (
                            <div className="flex h-11 w-11 items-center justify-center rounded-full bg-caramel font-serif text-xl font-bold text-white shadow-md transition-transform group-hover:scale-105">
                                {initial}
                            </div>
                        )}
                        <div className="flex flex-col">
                            <span className="font-serif text-2xl leading-none font-bold tracking-tight text-white">
                                {storeName}
                            </span>
                            <span className="mt-0.5 text-[10px] font-medium tracking-[0.2em] text-blush/90 uppercase">
                                {tagline}
                            </span>
                        </div>
                    </Link>

                    <div className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3.5 py-1.5 text-xs font-medium text-cream backdrop-blur-md">
                        <Star className="h-3.5 w-3.5 fill-caramel text-caramel" />
                        <span>4.9 • 1.200+ Pelanggan</span>
                    </div>
                </div>

                {/* Bottom Editorial Quote */}
                <div className="relative z-10 max-w-lg">
                    <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3.5 py-1 text-xs font-medium text-blush backdrop-blur-md">
                        <Sparkles className="h-3.5 w-3.5 text-caramel" />
                        <span>Panel Manajemen Butik Kue</span>
                    </div>
                    <h2 className="font-serif text-4xl leading-[1.15] font-semibold text-white xl:text-5xl">
                        Kelola Katalog Kue & Pesona{' '}
                        <span className="text-[#e7b98f] italic">
                            Patisserie Anda
                        </span>
                    </h2>
                    <p className="mt-4 text-sm leading-relaxed text-cream/80">
                        Perbarui menu kue musiman, atur harga promo, ubah
                        tampilan hero website, hingga kelola rekening transfer
                        penjual secara instan dari satu tempat.
                    </p>
                </div>
            </div>

            {/* Right Form Column */}
            <div className="relative flex flex-col justify-between overflow-hidden px-5 py-8 sm:px-10 lg:col-span-6 lg:px-14 xl:col-span-5">
                {/* Ambient warm glows */}
                <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full bg-caramel/10 blur-3xl"
                />
                <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -bottom-24 -left-24 h-72 w-72 rounded-full bg-blush/80 blur-3xl dark:bg-caramel/10"
                />

                {/* Top Bar */}
                <div className="relative z-10 flex items-center justify-between">
                    <Link
                        href={home()}
                        className="inline-flex items-center gap-2 rounded-full border border-border bg-white/80 px-4 py-2 text-xs font-semibold text-espresso shadow-xs backdrop-blur-sm transition-all hover:border-espresso hover:bg-white dark:bg-card dark:text-cream"
                    >
                        <ArrowLeft className="h-3.5 w-3.5" />
                        <span>Kembali ke Toko</span>
                    </Link>

                    <Link
                        href={home()}
                        className="flex items-center gap-2 lg:hidden"
                    >
                        {storeLogo ? (
                            <div className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-full border border-border bg-white">
                                <img
                                    src={storeLogo}
                                    alt={storeName}
                                    className="h-full w-full object-cover"
                                />
                            </div>
                        ) : (
                            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-espresso font-serif text-base font-bold text-cream dark:bg-caramel">
                                {initial}
                            </div>
                        )}
                        <span className="font-serif text-lg font-bold">
                            {storeName}
                        </span>
                    </Link>
                </div>

                {/* Centered Elevated Form Card */}
                <div className="relative z-10 mx-auto my-8 w-full max-w-md">
                    <div className="rounded-3xl border border-border/90 bg-white/95 p-7 shadow-[0_24px_60px_-18px_rgba(44,30,26,0.12)] backdrop-blur-sm sm:p-9 dark:bg-card">
                        <div className="mb-7 space-y-2 text-center">
                            <span className="inline-block text-[11px] font-semibold tracking-[0.2em] text-caramel uppercase">
                                Maison Crème Admin
                            </span>
                            <h1 className="font-serif text-3xl leading-tight font-semibold tracking-tight text-foreground">
                                {title}
                            </h1>
                            <p className="text-sm text-muted-foreground">
                                {description}
                            </p>
                        </div>

                        {children}
                    </div>
                </div>

                {/* Subtle Footer */}
                <div className="relative z-10 text-center text-xs text-muted-foreground">
                    © {new Date().getFullYear()} Maison Crème — Artisan
                    Patisserie & Cake Boutique
                </div>
            </div>
        </div>
    );
}
