import {
    Check,
    Copy,
    Instagram,
    MessageCircle,
    Share2,
} from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import {
    getCakeShareText,
    getCakeShareUrl,
    type CakeProduct,
} from '@/data/cakes';

interface ShareCakeBarProps {
    product: CakeProduct;
    storeName: string;
}

export function ShareCakeBar({ product, storeName }: ShareCakeBarProps) {
    const [copied, setCopied] = useState(false);

    const shareUrl = getCakeShareUrl(product);
    const shareText = getCakeShareText(product, storeName);
    const encodedUrl = encodeURIComponent(shareUrl);
    const encodedText = encodeURIComponent(shareText);
    const encodedWhatsApp = encodeURIComponent(`${shareText}\n${shareUrl}`);

    const handleCopyLink = async () => {
        try {
            await navigator.clipboard.writeText(shareUrl);
            setCopied(true);
            toast.success('Link kue berhasil disalin! Siap dibagikan.');
            setTimeout(() => setCopied(false), 2000);
        } catch {
            toast.error('Gagal menyalin link.');
        }
    };

    const handleShareInstagram = async () => {
        try {
            await navigator.clipboard.writeText(`${shareText}\n${shareUrl}`);
            toast.success(
                'Link & caption kue disalin! Tempelkan di Story, DM, atau Bio Instagram.',
            );
        } catch {
            toast.info('Membuka Instagram...');
        }
        window.open('https://www.instagram.com/', '_blank', 'noopener,noreferrer');
    };

    const handleNativeShare = async () => {
        if (typeof navigator !== 'undefined' && navigator.share) {
            try {
                await navigator.share({
                    title: `${product.name} — ${storeName}`,
                    text: shareText,
                    url: shareUrl,
                });
            } catch {
                // User cancelled share sheet
            }
        }
    };

    const supportsNativeShare =
        typeof navigator !== 'undefined' &&
        typeof navigator.share === 'function';

    return (
        <div className="flex flex-col gap-2">
            <span className="flex items-center gap-1.5 text-xs font-semibold text-espresso">
                <Share2 className="h-3.5 w-3.5 text-caramel" />
                Bagikan Kue Ini
            </span>

            <div className="flex flex-wrap items-center gap-2">
                {/* WhatsApp */}
                <a
                    href={`https://wa.me/?text=${encodedWhatsApp}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#25D366] px-3.5 py-1.5 text-xs font-semibold text-white shadow-xs transition-all hover:bg-[#1fb858] active:scale-95"
                >
                    <MessageCircle className="h-3.5 w-3.5" />
                    <span>WhatsApp</span>
                </a>

                {/* Instagram */}
                <button
                    type="button"
                    onClick={handleShareInstagram}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-gradient-to-tr from-[#f9ce34] via-[#ee2a7b] to-[#6228d7] px-3.5 py-1.5 text-xs font-semibold text-white shadow-xs transition-all hover:opacity-90 active:scale-95"
                >
                    <Instagram className="h-3.5 w-3.5" />
                    <span>Instagram</span>
                </button>

                {/* Facebook */}
                <a
                    href={`https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#1877F2] px-3.5 py-1.5 text-xs font-semibold text-white shadow-xs transition-all hover:bg-[#1565d8] active:scale-95"
                >
                    <svg
                        className="h-3.5 w-3.5 fill-current"
                        viewBox="0 0 24 24"
                        aria-hidden="true"
                    >
                        <path d="M13.5 21v-8.2h2.8l.4-3.2h-3.2V7.5c0-.9.3-1.6 1.6-1.6h1.7V3.1c-.3 0-1.3-.1-2.5-.1-2.5 0-4.1 1.5-4.1 4.2v2.4H7.5v3.2h2.7V21h3.3z" />
                    </svg>
                    <span>Facebook</span>
                </a>

                {/* X / Twitter */}
                <a
                    href={`https://twitter.com/intent/tweet?text=${encodedText}&url=${encodedUrl}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#14171A] px-3.5 py-1.5 text-xs font-semibold text-white shadow-xs transition-all hover:bg-black active:scale-95"
                >
                    <svg
                        className="h-3 w-3 fill-current"
                        viewBox="0 0 24 24"
                        aria-hidden="true"
                    >
                        <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                    </svg>
                    <span>X</span>
                </a>

                {/* Copy Link */}
                <button
                    type="button"
                    onClick={handleCopyLink}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#dfd3c4] bg-white px-3.5 py-1.5 text-xs font-semibold text-espresso transition-all hover:border-espresso active:scale-95"
                >
                    {copied ? (
                        <>
                            <Check className="h-3.5 w-3.5 text-emerald-700" />
                            <span>Tersalin</span>
                        </>
                    ) : (
                        <>
                            <Copy className="h-3.5 w-3.5 text-caramel" />
                            <span>Salin Link</span>
                        </>
                    )}
                </button>

                {supportsNativeShare && (
                    <button
                        type="button"
                        onClick={handleNativeShare}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#dfd3c4] bg-blush px-3.5 py-1.5 text-xs font-semibold text-espresso transition-all hover:bg-caramel hover:text-white active:scale-95"
                    >
                        <Share2 className="h-3.5 w-3.5" />
                        <span>Lainnya</span>
                    </button>
                )}
            </div>
        </div>
    );
}
