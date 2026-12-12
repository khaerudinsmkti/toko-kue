<?php

namespace App\Services;

use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

class ImageCompressionService
{
    /**
     * Resize and compress an uploaded image into WebP (or JPEG fallback) on the public disk.
     */
    public function storeCompressed(
        UploadedFile $file,
        string $directory = 'cakes',
        int $maxDimension = 1200,
        int $quality = 80,
    ): string {
        if (! extension_loaded('gd')) {
            $stored = $file->store($directory, 'public');

            return Storage::url($stored);
        }

        $rawContents = $file->get();
        $source = @imagecreatefromstring($rawContents);

        if ($source === false) {
            $stored = $file->store($directory, 'public');

            return Storage::url($stored);
        }

        $origWidth = imagesx($source);
        $origHeight = imagesy($source);

        if ($origWidth <= 0 || $origHeight <= 0) {
            imagedestroy($source);
            $stored = $file->store($directory, 'public');

            return Storage::url($stored);
        }

        $scale = min(1.0, $maxDimension / max($origWidth, $origHeight));
        $targetWidth = max(1, (int) round($origWidth * $scale));
        $targetHeight = max(1, (int) round($origHeight * $scale));

        $canvas = imagecreatetruecolor($targetWidth, $targetHeight);

        if ($canvas === false) {
            imagedestroy($source);
            $stored = $file->store($directory, 'public');

            return Storage::url($stored);
        }

        // Preserve transparency for PNG/WebP
        imagealphablending($canvas, false);
        imagesavealpha($canvas, true);
        $transparent = imagecolorallocatealpha($canvas, 255, 255, 255, 127);
        if ($transparent !== false) {
            imagefilledrectangle($canvas, 0, 0, $targetWidth, $targetHeight, $transparent);
        }

        imagecopyresampled(
            $canvas,
            $source,
            0,
            0,
            0,
            0,
            $targetWidth,
            $targetHeight,
            $origWidth,
            $origHeight,
        );

        imagedestroy($source);

        $useWebp = function_exists('imagewebp');
        $extension = $useWebp ? 'webp' : 'jpg';
        $filename = trim($directory, '/').'/'.Str::ulid().'.'.$extension;

        ob_start();
        $encoded = $useWebp
            ? imagewebp($canvas, null, $quality)
            : imagejpeg($canvas, null, $quality);
        $binary = ob_get_clean();

        imagedestroy($canvas);

        if (! $encoded || $binary === false || $binary === '') {
            $stored = $file->store($directory, 'public');

            return Storage::url($stored);
        }

        Storage::disk('public')->put($filename, $binary);

        return Storage::url($filename);
    }

    /**
     * Delete a locally stored public disk image if it belongs to the given directory.
     */
    public function deleteIfLocal(string $urlPath, string $directory = 'cakes'): void
    {
        $prefix = '/storage/'.trim($directory, '/').'/';
        if (str_starts_with($urlPath, $prefix)) {
            $relativePath = Str::after($urlPath, '/storage/');
            Storage::disk('public')->delete($relativePath);
        }
    }
}
