import { useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/utils';

interface ShimmerImageProps {
    src: string;
    alt: string;
    className?: string;
    containerClassName?: string;
    loading?: 'lazy' | 'eager';
    imgStyle?: React.CSSProperties;
}

export function ShimmerImage({
    src,
    alt,
    className,
    containerClassName,
    loading = 'lazy',
    imgStyle,
}: ShimmerImageProps) {
    const imgRef = useRef<HTMLImageElement | null>(null);
    const [loaded, setLoaded] = useState(false);

    useEffect(() => {
        setLoaded(false);
        const img = imgRef.current;
        if (img && img.complete && img.naturalWidth > 0) {
            setLoaded(true);
        }
    }, [src]);

    return (
        <div
            className={cn(
                'relative h-full w-full overflow-hidden bg-[#efe6db]',
                containerClassName,
            )}
        >
            {/* Shimmer Skeleton Overlay */}
            {!loaded && (
                <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 overflow-hidden bg-[#ede3d7]"
                >
                    <div className="bakery-shimmer-sweep h-full w-full bg-gradient-to-r from-transparent via-white/65 to-transparent" />
                </div>
            )}

            <img
                ref={imgRef}
                src={src}
                alt={alt}
                loading={loading}
                style={imgStyle}
                onLoad={() => setLoaded(true)}
                onError={() => setLoaded(true)}
                className={cn(
                    'h-full w-full object-cover transition-opacity duration-500 ease-out',
                    loaded ? 'opacity-100' : 'opacity-0',
                    className,
                )}
            />
        </div>
    );
}
