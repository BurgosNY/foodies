'use client';

import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Place, MenuItem, JournalEntry } from '@/types';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { PlaceSearch } from './PlaceSearch';
import { StarRating } from './StarRating';
import { ImageUpload } from './ImageUpload';
import { X, Plus, Loader2 } from 'lucide-react';

const entrySchema = z.object({
  notes: z.string().optional(),
  tags: z.array(z.string()),
  totalSpent: z.number().optional(),
});

type EntryFormData = z.infer<typeof entrySchema>;

interface NewEntryDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (entry: Omit<JournalEntry, 'id' | 'userId' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  editEntry?: JournalEntry;
}

export function NewEntryDialog({ open, onOpenChange, onSubmit, editEntry }: NewEntryDialogProps) {
  const [place, setPlace] = useState<Place | null>(editEntry?.place || null);
  const [rating, setRating] = useState(editEntry?.rating || 0);
  const [visitDate, setVisitDate] = useState(
    editEntry ? new Date(editEntry.visitDate).toISOString().split('T')[0] : new Date().toISOString().split('T')[0]
  );
  const [images, setImages] = useState<string[]>(editEntry?.photos || []);
  const [menuItems, setMenuItems] = useState<MenuItem[]>(editEntry?.menuItems || []);
  const [tagInput, setTagInput] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { register, handleSubmit, setValue, watch, reset } = useForm<EntryFormData>({
    resolver: zodResolver(entrySchema),
    defaultValues: {
      notes: editEntry?.notes || '',
      tags: editEntry?.tags || [],
      totalSpent: editEntry?.totalSpent,
    },
  });

  const tags = watch('tags');

  // Sync form state when editEntry changes or dialog opens
  useEffect(() => {
    if (open) {
      setPlace(editEntry?.place || null);
      setRating(editEntry?.rating || 0);
      setVisitDate(
        editEntry ? new Date(editEntry.visitDate).toISOString().split('T')[0] : new Date().toISOString().split('T')[0]
      );
      setImages(editEntry?.photos || []);
      setMenuItems(editEntry?.menuItems || []);
      reset({
        notes: editEntry?.notes || '',
        tags: editEntry?.tags || [],
        totalSpent: editEntry?.totalSpent,
      });
    }
  }, [open, editEntry, reset]);

  const handleAddTag = () => {
    const tag = tagInput.trim().toLowerCase();
    if (tag && !tags.includes(tag)) {
      setValue('tags', [...tags, tag]);
      setTagInput('');
    }
  };

  const handleRemoveTag = (tagToRemove: string) => {
    setValue('tags', tags.filter((t) => t !== tagToRemove));
  };

  const handleMenuParsed = (result: { items?: MenuItem[] }) => {
    if (result.items) {
      setMenuItems((prev) => [...prev, ...result.items!]);
    }
  };

  const handleBillParsed = (result: { items?: MenuItem[]; total?: number }) => {
    if (result.items) {
      setMenuItems((prev) => [...prev, ...result.items!]);
    }
    if (result.total) {
      setValue('totalSpent', result.total);
    }
  };

  const onFormSubmit = async (data: EntryFormData) => {
    if (!place) return;
    if (rating === 0) return;

    setIsSubmitting(true);
    try {
      await onSubmit({
        place,
        visitDate: new Date(visitDate),
        rating,
        notes: data.notes || '',
        photos: images,
        menuItems,
        totalSpent: data.totalSpent,
        tags: data.tags,
        isPrivate: true,
      });

      // Reset form
      setPlace(null);
      setRating(0);
      setVisitDate(new Date().toISOString().split('T')[0]);
      setImages([]);
      setMenuItems([]);
      reset();
      onOpenChange(false);
    } catch (error) {
      console.error('Error submitting entry:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] p-0">
        <DialogHeader className="px-6 pt-6">
          <DialogTitle>{editEntry ? 'Edit Entry' : 'Add New Entry'}</DialogTitle>
        </DialogHeader>
        <ScrollArea className="max-h-[calc(90vh-100px)]">
          <form onSubmit={handleSubmit(onFormSubmit)} className="space-y-6 px-6 pb-6">
            <div className="space-y-2">
              <label className="text-sm font-medium">Place *</label>
              <PlaceSearch
                onSelect={setPlace}
                defaultValue={place?.name || ''}
              />
              {place && (
                <div className="flex items-center gap-2 rounded-md bg-muted p-2 text-sm">
                  <span className="font-medium">{place.name}</span>
                  <span className="text-muted-foreground">•</span>
                  <span className="text-muted-foreground truncate">{place.address}</span>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="ml-auto h-6 w-6"
                    onClick={() => setPlace(null)}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Visit Date *</label>
                <Input
                  type="date"
                  value={visitDate}
                  onChange={(e) => setVisitDate(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Rating *</label>
                <div className="pt-1">
                  <StarRating value={rating} onChange={setRating} size="lg" />
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Photos</label>
              <ImageUpload
                images={images}
                onImagesChange={setImages}
                onParseMenu={handleMenuParsed}
                onParseBill={handleBillParsed}
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Notes</label>
              <Textarea
                {...register('notes')}
                placeholder="How was your experience? What did you like?"
                rows={3}
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">What You Had</label>
              {menuItems.length > 0 && (
                <div className="flex flex-wrap gap-2 mb-2">
                  {menuItems.map((item, idx) => (
                    <Badge key={idx} variant="secondary" className="pr-1">
                      {item.name}
                      {item.price && ` - $${item.price.toFixed(2)}`}
                      <button
                        type="button"
                        onClick={() => setMenuItems(menuItems.filter((_, i) => i !== idx))}
                        className="ml-1 rounded-full hover:bg-muted-foreground/20 p-0.5"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </Badge>
                  ))}
                </div>
              )}
              <div className="flex gap-2">
                <Input
                  placeholder="Add a menu item..."
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      const target = e.target as HTMLInputElement;
                      if (target.value.trim()) {
                        setMenuItems([...menuItems, { name: target.value.trim() }]);
                        target.value = '';
                      }
                    }
                  }}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Total Spent</label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">$</span>
                  <Input
                    type="number"
                    step="0.01"
                    min="0"
                    {...register('totalSpent', { valueAsNumber: true })}
                    className="pl-7"
                    placeholder="0.00"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Tags</label>
                <div className="flex gap-2">
                  <Input
                    placeholder="Add tags..."
                    value={tagInput}
                    onChange={(e) => setTagInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddTag();
                      }
                    }}
                  />
                  <Button type="button" variant="outline" size="icon" onClick={handleAddTag}>
                    <Plus className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </div>

            {tags.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {tags.map((tag) => (
                  <Badge key={tag} variant="outline" className="pr-1">
                    {tag}
                    <button
                      type="button"
                      onClick={() => handleRemoveTag(tag)}
                      className="ml-1 rounded-full hover:bg-muted-foreground/20 p-0.5"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </Badge>
                ))}
              </div>
            )}

            <div className="flex justify-end gap-2 pt-4 border-t">
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={!place || rating === 0 || isSubmitting}
              >
                {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {editEntry ? 'Update Entry' : 'Add Entry'}
              </Button>
            </div>
          </form>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
}
