'use client';

import { JournalEntry } from '@/types';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
  SheetFooter,
} from '@/components/ui/sheet';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { StarRating } from './StarRating';
import { format } from 'date-fns';
import {
  MapPin,
  Calendar,
  DollarSign,
  Pencil,
  Trash2,
  Phone,
  Globe,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import Image from 'next/image';
import { useState } from 'react';

interface EntryPanelProps {
  entry: JournalEntry | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onEdit?: (entry: JournalEntry) => void;
  onDelete?: (entry: JournalEntry) => void;
}

export function EntryPanel({ entry, open, onOpenChange, onEdit, onDelete }: EntryPanelProps) {
  const [currentPhotoIndex, setCurrentPhotoIndex] = useState(0);
  const priceSymbols = ['', '$', '$$', '$$$', '$$$$'];

  if (!entry) return null;

  const hasMultiplePhotos = entry.photos.length > 1;

  const nextPhoto = () => {
    setCurrentPhotoIndex((prev) => (prev + 1) % entry.photos.length);
  };

  const prevPhoto = () => {
    setCurrentPhotoIndex((prev) => (prev - 1 + entry.photos.length) % entry.photos.length);
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full sm:max-w-md p-0 flex flex-col">
        {entry.photos.length > 0 && (
          <div className="relative aspect-video w-full flex-shrink-0">
            <Image
              src={entry.photos[currentPhotoIndex]}
              alt={entry.place.name}
              fill
              className="object-cover"
            />
            {hasMultiplePhotos && (
              <>
                <button
                  onClick={prevPhoto}
                  className="absolute left-2 top-1/2 -translate-y-1/2 rounded-full bg-black/50 p-1 text-white hover:bg-black/70"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
                <button
                  onClick={nextPhoto}
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full bg-black/50 p-1 text-white hover:bg-black/70"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
                <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex gap-1">
                  {entry.photos.map((_, idx) => (
                    <button
                      key={idx}
                      onClick={() => setCurrentPhotoIndex(idx)}
                      className={`h-2 w-2 rounded-full transition-colors ${
                        idx === currentPhotoIndex ? 'bg-white' : 'bg-white/50'
                      }`}
                    />
                  ))}
                </div>
              </>
            )}
          </div>
        )}

        <ScrollArea className="flex-1">
          <div className="p-4 space-y-4">
            <SheetHeader className="p-0">
              <SheetTitle className="text-xl">{entry.place.name}</SheetTitle>
              <SheetDescription className="flex items-center">
                <MapPin className="mr-1 h-3 w-3" />
                {entry.place.address}
              </SheetDescription>
            </SheetHeader>

            <div className="flex items-center justify-between">
              <StarRating value={entry.rating} readonly size="lg" />
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Calendar className="h-4 w-4" />
                {format(entry.visitDate, 'MMMM d, yyyy')}
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {entry.place.priceLevel && (
                <Badge variant="outline">
                  {priceSymbols[entry.place.priceLevel]}
                </Badge>
              )}
              {entry.totalSpent && (
                <Badge variant="outline">
                  <DollarSign className="mr-1 h-3 w-3" />
                  {entry.totalSpent.toFixed(2)} spent
                </Badge>
              )}
            </div>

            {entry.notes && (
              <div className="space-y-1">
                <h4 className="text-sm font-medium">Notes</h4>
                <p className="text-sm text-muted-foreground whitespace-pre-wrap">
                  {entry.notes}
                </p>
              </div>
            )}

            {entry.menuItems && entry.menuItems.length > 0 && (
              <div className="space-y-2">
                <h4 className="text-sm font-medium">What I had</h4>
                <div className="space-y-1">
                  {entry.menuItems.map((item, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between text-sm py-1 border-b border-border/50 last:border-0"
                    >
                      <span>{item.name}</span>
                      {item.price && (
                        <span className="text-muted-foreground">
                          ${item.price.toFixed(2)}
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {entry.tags.length > 0 && (
              <div className="space-y-2">
                <h4 className="text-sm font-medium">Tags</h4>
                <div className="flex flex-wrap gap-2">
                  {entry.tags.map((tag) => (
                    <Badge key={tag} variant="secondary">
                      {tag}
                    </Badge>
                  ))}
                </div>
              </div>
            )}

            {(entry.place.phoneNumber || entry.place.website) && (
              <div className="space-y-2 pt-2 border-t">
                <h4 className="text-sm font-medium">Contact</h4>
                {entry.place.phoneNumber && (
                  <a
                    href={`tel:${entry.place.phoneNumber}`}
                    className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
                  >
                    <Phone className="h-4 w-4" />
                    {entry.place.phoneNumber}
                  </a>
                )}
                {entry.place.website && (
                  <a
                    href={entry.place.website}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
                  >
                    <Globe className="h-4 w-4" />
                    Visit website
                  </a>
                )}
              </div>
            )}
          </div>
        </ScrollArea>

        <SheetFooter className="border-t p-4 flex-row gap-2">
          <Button
            variant="outline"
            className="flex-1"
            onClick={() => {
              onEdit?.(entry);
              onOpenChange(false);
            }}
          >
            <Pencil className="mr-2 h-4 w-4" />
            Edit
          </Button>
          <Button
            variant="destructive"
            className="flex-1"
            onClick={() => {
              onDelete?.(entry);
              onOpenChange(false);
            }}
          >
            <Trash2 className="mr-2 h-4 w-4" />
            Delete
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
