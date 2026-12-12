export interface CompressedImageResult {
    file: File;
    previewUrl: string;
    originalSize: number;
    compressedSize: number;
}

export function formatFileSize(bytes: number): string {
    if (bytes < 1024) {
        return `${bytes} B`;
    }
    if (bytes < 1024 * 1024) {
        return `${Math.round(bytes / 1024)} KB`;
    }
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

/**
 * Compress and resize an image File in the browser using Canvas (WebP / JPEG fallback)
 * to save bandwidth and server memory before upload.
 */
export async function compressImageFile(
    file: File,
    maxDimension = 1200,
    quality = 0.82,
): Promise<CompressedImageResult> {
    const originalSize = file.size;

    const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
            if (typeof reader.result === 'string') {
                resolve(reader.result);
            } else {
                reject(new Error('Gagal membaca file gambar.'));
            }
        };
        reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
        reader.readAsDataURL(file);
    });

    const image = await new Promise<HTMLImageElement>((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = () => reject(new Error('Gagal memuat preview gambar.'));
        img.src = dataUrl;
    });

    const scale = Math.min(
        1,
        maxDimension / Math.max(image.naturalWidth, image.naturalHeight),
    );
    const width = Math.max(1, Math.round(image.naturalWidth * scale));
    const height = Math.max(1, Math.round(image.naturalHeight * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;

    const ctx = canvas.getContext('2d');
    if (!ctx) {
        return {
            file,
            previewUrl: URL.createObjectURL(file),
            originalSize,
            compressedSize: originalSize,
        };
    }

    ctx.drawImage(image, 0, 0, width, height);

    const blob = await new Promise<Blob | null>((resolve) => {
        canvas.toBlob(
            (webpBlob) => {
                if (webpBlob && webpBlob.type === 'image/webp') {
                    resolve(webpBlob);
                } else {
                    canvas.toBlob(
                        (jpegBlob) => resolve(jpegBlob),
                        'image/jpeg',
                        quality,
                    );
                }
            },
            'image/webp',
            quality,
        );
    });

    if (!blob || blob.size >= originalSize) {
        return {
            file,
            previewUrl: URL.createObjectURL(file),
            originalSize,
            compressedSize: originalSize,
        };
    }

    const extension = blob.type === 'image/webp' ? 'webp' : 'jpg';
    const baseName = file.name.replace(/\.[^/.]+$/, '') || 'cake';
    const compressedFile = new File([blob], `${baseName}.${extension}`, {
        type: blob.type,
        lastModified: Date.now(),
    });

    return {
        file: compressedFile,
        previewUrl: URL.createObjectURL(compressedFile),
        originalSize,
        compressedSize: compressedFile.size,
    };
}
