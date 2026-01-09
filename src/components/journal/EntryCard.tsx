'use client';

import { JournalEntry } from '@/types';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { StarRating } from './StarRating';
import { format } from 'date-fns';
import { MapPin, Calendar, DollarSign, MoreHorizontal, Pencil, Trash2 } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import Image from 'next/image';

interface EntryCardProps {
  entry: JournalEntry;
  onEdit?: (entry: JournalEntry) => void;
  onDelete?: (entry: JournalEntry) => void;
}

export function EntryCard({ entry, onEdit, onDelete }: EntryCardProps) {
  const priceSymbols = ['', '$', '$$', '$$$', '$$$$'];

  return (
    <Card className="group overflow-hidden transition-shadow hover:shadow-lg">
      {entry.photos.length > 0 && (
        <div className="relative aspect-video overflow-hidden">
          <Image
            src={entry.photos[0]}
            alt={entry.place.name}
            fill
            className="object-cover transition-transform group-hover:scale-105"
          />
          {entry.photos.length > 1 && (
            <div className="absolute bottom-2 right-2 rounded-full bg-black/60 px-2 py-1 text-xs text-white">
              +{entry.photos.length - 1} more
            </div>
          )}
        </div>
      )}
      <CardHeader className="flex flex-row items-start justify-between space-y-0 pb-2">
        <div className="space-y-1">
          <h3 className="font-semibold leading-none">{entry.place.name}</h3>
          <div className="flex items-center text-sm text-muted-foreground">
            <MapPin className="mr-1 h-3 w-3" />
            <span className="line-clamp-1">{entry.place.address}</span>
          </div>
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className="h-8 w-8">
              <MoreHorizontal className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={() => onEdit?.(entry)}>
              <Pencil className="mr-2 h-4 w-4" />
              Edit
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={() => onDelete?.(entry)}
              className="text-destructive"
            >
              <Trash2 className="mr-2 h-4 w-4" />
              Delete
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="flex items-center justify-between">
          <StarRating value={entry.rating} readonly size="sm" />
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Calendar className="h-3 w-3" />
            {format(entry.visitDate, 'MMM d, yyyy')}
          </div>
        </div>

        {entry.notes && (
          <p className="text-sm text-muted-foreground line-clamp-3">{entry.notes}</p>
        )}

        <div className="flex flex-wrap gap-2">
          {entry.place.priceLevel && (
            <Badge variant="outline" className="text-xs">
              {priceSymbols[entry.place.priceLevel]}
            </Badge>
          )}
          {entry.totalSpent && (
            <Badge variant="outline" className="text-xs">
              <DollarSign className="mr-1 h-3 w-3" />
              {entry.totalSpent.toFixed(2)}
            </Badge>
          )}
          {entry.tags.map((tag) => (
            <Badge key={tag} variant="secondary" className="text-xs">
              {tag}
            </Badge>
          ))}
        </div>

        {entry.menuItems && entry.menuItems.length > 0 && (
          <div className="border-t pt-2">
            <p className="text-xs font-medium text-muted-foreground mb-1">
              What I had:
            </p>
            <div className="flex flex-wrap gap-1">
              {entry.menuItems.slice(0, 3).map((item, idx) => (
                <Badge key={idx} variant="outline" className="text-xs font-normal">
                  {item.name}
                </Badge>
              ))}
              {entry.menuItems.length > 3 && (
                <Badge variant="outline" className="text-xs font-normal">
                  +{entry.menuItems.length - 3} more
                </Badge>
              )}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
