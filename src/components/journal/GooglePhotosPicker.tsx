'use client';

import { useState, useEffect } from 'react';
import { useGooglePhotos, GooglePhoto } from '@/hooks/useGooglePhotos';
import { useAuth } from '@/contexts/AuthContext';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Loader2, ImageIcon, Check, AlertCircle, ExternalLink } from 'lucide-react';
import { cn } from '@/lib/utils';

interface GooglePhotosPickerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSelect: (images: string[]) => void;
}

export function GooglePhotosPicker({ open, onOpenChange, onSelect }: GooglePhotosPickerProps) {
  const { googleAccessToken } = useAuth();
  const { isReady, isLoading, error, photos, isPickerOpen, openPicker, reset } = useGooglePhotos();
  const [selectedPhotos, setSelectedPhotos] = useState<Set<string>>(new Set());
  const [isDownloading, setIsDownloading] = useState(false);

  // Reset state when dialog closes
  useEffect(() => {
    if (!open) {
      setSelectedPhotos(new Set());
    }
  }, [open]);

  // Auto-select all photos when they come back from the picker
  useEffect(() => {
    if (photos.length > 0) {
      setSelectedPhotos(new Set(photos.map(p => p.id)));
    }
  }, [photos]);

  const togglePhoto = (photo: GooglePhoto) => {
    const newSelected = new Set(selectedPhotos);
    if (newSelected.has(photo.id)) {
      newSelected.delete(photo.id);
    } else {
      newSelected.add(photo.id);
    }
    setSelectedPhotos(newSelected);
  };

  const handleConfirm = async () => {
    const selected = photos.filter(p => selectedPhotos.has(p.id));
    if (selected.length === 0) return;

    setIsDownloading(true);
    const images: string[] = [];

    for (const photo of selected) {
      try {
        // Use baseUrl with size parameter
        // Picker API baseUrls require OAuth token (per Google docs)
        const imageUrl = `${photo.baseUrl}=w1200-h1200`;
        const response = await fetch(`/api/photos/download?url=${encodeURIComponent(imageUrl)}`, {
          headers: {
            'Authorization': `Bearer ${googleAccessToken}`,
          },
        });
        const data = await response.json();
        if (data.base64) {
          images.push(data.base64);
        }
      } catch (e) {
        console.error('Failed to download image:', e);
      }
    }

    setIsDownloading(false);
    if (images.length > 0) {
      onSelect(images);
    }
    onOpenChange(false);
    reset();
  };

  const handleClose = () => {
    onOpenChange(false);
    reset();
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-4xl max-h-[80vh] flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ImageIcon className="h-5 w-5" />
            Select from Google Photos
          </DialogTitle>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto min-h-[300px]">
          {/* Initial state */}
          {photos.length === 0 && !isLoading && !isPickerOpen && !error && (
            <div className="flex flex-col items-center justify-center h-full py-12 text-center">
              {!isReady ? (
                <>
                  <AlertCircle className="h-12 w-12 text-amber-500 mb-4" />
                  <p className="text-muted-foreground mb-2">
                    Google Photos access not available
                  </p>
                  <p className="text-sm text-muted-foreground mb-4 max-w-md">
                    Please sign out and sign back in to grant Google Photos access.
                  </p>
                </>
              ) : (
                <>
                  <ImageIcon className="h-16 w-16 text-muted-foreground mb-4" />
                  <p className="text-muted-foreground mb-2">
                    Select photos from your Google Photos library
                  </p>
                  <p className="text-sm text-muted-foreground mb-4 max-w-md">
                    A popup will open where you can browse and select the photos you want to add.
                  </p>
                  <Button onClick={openPicker}>
                    <ExternalLink className="h-4 w-4 mr-2" />
                    Open Google Photos Picker
                  </Button>
                </>
              )}
            </div>
          )}

          {/* Picker is open in popup */}
          {isPickerOpen && (
            <div className="flex flex-col items-center justify-center h-full py-12 text-center">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground mb-4" />
              <p className="text-muted-foreground mb-2">
                Select photos in the Google Photos popup window
              </p>
              <p className="text-sm text-muted-foreground">
                When you&apos;re done selecting, click &quot;Done&quot; in the picker.
              </p>
            </div>
          )}

          {/* Error state */}
          {error && (
            <div className="flex flex-col items-center justify-center h-full py-12 text-center">
              <AlertCircle className="h-12 w-12 text-destructive mb-4" />
              <p className="text-destructive font-medium mb-2">Failed to load photos</p>
              <p className="text-sm text-muted-foreground mb-4 max-w-md">{error}</p>
              <Button onClick={openPicker} variant="outline">
                Try Again
              </Button>
            </div>
          )}

          {/* Loading state (after picker closes, fetching results) */}
          {isLoading && !isPickerOpen && photos.length === 0 && (
            <div className="flex flex-col items-center justify-center h-full py-12">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground mb-4" />
              <p className="text-muted-foreground">Loading selected photos...</p>
            </div>
          )}

          {/* Photos grid - shows after user selected in picker */}
          {photos.length > 0 && (
            <>
              <p className="text-sm text-muted-foreground px-1 mb-3">
                You selected {photos.length} photo{photos.length !== 1 ? 's' : ''}.
                Uncheck any you don&apos;t want to add:
              </p>
              <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-2 p-1">
                {photos.map((photo) => (
                  <button
                    key={photo.id}
                    onClick={() => togglePhoto(photo)}
                    className={cn(
                      "relative aspect-square rounded-lg overflow-hidden border-2 transition-all",
                      selectedPhotos.has(photo.id)
                        ? "border-primary ring-2 ring-primary ring-offset-2"
                        : "border-transparent hover:border-muted-foreground/50 opacity-50"
                    )}
                  >
                    <img
                      src={`${photo.baseUrl}=w200-h200-c`}
                      alt={photo.filename}
                      className="w-full h-full object-cover"
                      loading="lazy"
                    />
                    {selectedPhotos.has(photo.id) && (
                      <div className="absolute inset-0 bg-primary/20 flex items-center justify-center">
                        <div className="bg-primary text-primary-foreground rounded-full p-1">
                          <Check className="h-4 w-4" />
                        </div>
                      </div>
                    )}
                  </button>
                ))}
              </div>
            </>
          )}
        </div>

        {/* Footer with selection count and confirm */}
        {photos.length > 0 && (
          <DialogFooter className="border-t pt-4">
            <div className="flex items-center justify-between w-full">
              <span className="text-sm text-muted-foreground">
                {selectedPhotos.size} photo{selectedPhotos.size !== 1 ? 's' : ''} selected
              </span>
              <div className="flex gap-2">
                <Button variant="outline" onClick={handleClose}>
                  Cancel
                </Button>
                <Button
                  onClick={handleConfirm}
                  disabled={selectedPhotos.size === 0 || isDownloading}
                >
                  {isDownloading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin mr-2" />
                      Downloading...
                    </>
                  ) : (
                    `Add ${selectedPhotos.size} Photo${selectedPhotos.size !== 1 ? 's' : ''}`
                  )}
                </Button>
              </div>
            </div>
          </DialogFooter>
        )}
      </DialogContent>
    </Dialog>
  );
}
