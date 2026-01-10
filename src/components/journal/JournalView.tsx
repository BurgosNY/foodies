'use client';

import { useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useJournalEntries } from '@/hooks/useJournalEntries';
import { JournalEntry } from '@/types';
import { EntryCard } from './EntryCard';
import { NewEntryDialog } from './NewEntryDialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Plus, Search, UtensilsCrossed, Loader2, LayoutGrid, Map } from 'lucide-react';
import { MapView } from './MapView';
import { EntryPanel } from './EntryPanel';
import { Toaster, toast } from 'sonner';

export function JournalView() {
  const { user, signInWithGoogle, isConfigured } = useAuth();
  const { entries, loading, addEntry, updateEntry, deleteEntry } = useJournalEntries();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingEntry, setEditingEntry] = useState<JournalEntry | undefined>();
  const [deletingEntry, setDeletingEntry] = useState<JournalEntry | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'recent' | 'rating' | 'name'>('recent');
  const [viewMode, setViewMode] = useState<'grid' | 'map'>('grid');
  const [selectedEntry, setSelectedEntry] = useState<JournalEntry | null>(null);

  const filteredEntries = entries
    .filter((entry) => {
      if (!searchQuery) return true;
      const query = searchQuery.toLowerCase();
      return (
        entry.place.name.toLowerCase().includes(query) ||
        entry.place.address.toLowerCase().includes(query) ||
        entry.notes.toLowerCase().includes(query) ||
        entry.tags.some((tag) => tag.toLowerCase().includes(query))
      );
    })
    .sort((a, b) => {
      switch (sortBy) {
        case 'rating':
          return b.rating - a.rating;
        case 'name':
          return a.place.name.localeCompare(b.place.name);
        case 'recent':
        default:
          return new Date(b.visitDate).getTime() - new Date(a.visitDate).getTime();
      }
    });

  const handleAddEntry = async (entry: Omit<JournalEntry, 'id' | 'userId' | 'createdAt' | 'updatedAt'>) => {
    try {
      if (editingEntry) {
        await updateEntry(editingEntry.id, entry);
        toast.success('Entry updated successfully');
      } else {
        await addEntry(entry);
        toast.success('Entry added successfully');
      }
      setEditingEntry(undefined);
    } catch (error) {
      console.error('Error saving entry:', error);
      toast.error('Something went wrong');
    }
  };

  const handleEdit = (entry: JournalEntry) => {
    setEditingEntry(entry);
    setIsDialogOpen(true);
  };

  const handleDelete = async () => {
    if (!deletingEntry) return;
    try {
      await deleteEntry(deletingEntry.id);
      toast.success('Entry deleted');
      setDeletingEntry(null);
    } catch {
      toast.error('Failed to delete entry');
    }
  };

  if (!isConfigured) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center text-center">
        <div className="rounded-full bg-muted p-6 mb-6">
          <UtensilsCrossed className="h-12 w-12 text-muted-foreground" />
        </div>
        <h2 className="text-2xl font-bold mb-2">Welcome to Foodies</h2>
        <p className="text-muted-foreground mb-6 max-w-md">
          Your personal food journal to track and remember all the amazing places you&apos;ve eaten at.
        </p>
        <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 max-w-md">
          <p className="text-amber-800 text-sm">
            <strong>Setup Required:</strong> Please configure your Firebase credentials in <code className="bg-amber-100 px-1 rounded">.env.local</code> to get started.
          </p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center text-center">
        <div className="rounded-full bg-muted p-6 mb-6">
          <UtensilsCrossed className="h-12 w-12 text-muted-foreground" />
        </div>
        <h2 className="text-2xl font-bold mb-2">Welcome to Foodies</h2>
        <p className="text-muted-foreground mb-6 max-w-md">
          Your personal food journal to track and remember all the amazing places you&apos;ve eaten at.
        </p>
        <Button size="lg" onClick={signInWithGoogle}>
          Sign in with Google to get started
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Toaster richColors position="top-right" />

      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold">My Food Journal</h1>
          <p className="text-muted-foreground">
            {entries.length} {entries.length === 1 ? 'place' : 'places'} visited
          </p>
        </div>
        <Button onClick={() => {
          setEditingEntry(undefined);
          setIsDialogOpen(true);
        }}>
          <Plus className="mr-2 h-4 w-4" />
          Add Entry
        </Button>
      </div>

      <div className="flex flex-col gap-4 sm:flex-row">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search places, notes, tags..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
          />
        </div>
        <Select value={sortBy} onValueChange={(v) => setSortBy(v as typeof sortBy)}>
          <SelectTrigger className="w-full sm:w-[180px]">
            <SelectValue placeholder="Sort by" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="recent">Most Recent</SelectItem>
            <SelectItem value="rating">Highest Rated</SelectItem>
            <SelectItem value="name">Name (A-Z)</SelectItem>
          </SelectContent>
        </Select>
        <div className="flex rounded-md border">
          <Button
            variant={viewMode === 'grid' ? 'secondary' : 'ghost'}
            size="icon"
            className="rounded-r-none"
            onClick={() => setViewMode('grid')}
          >
            <LayoutGrid className="h-4 w-4" />
          </Button>
          <Button
            variant={viewMode === 'map' ? 'secondary' : 'ghost'}
            size="icon"
            className="rounded-l-none border-l"
            onClick={() => setViewMode('map')}
          >
            <Map className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      ) : filteredEntries.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-12 text-center">
          {searchQuery ? (
            <>
              <p className="text-lg font-medium">No results found</p>
              <p className="text-muted-foreground">Try a different search term</p>
            </>
          ) : (
            <>
              <div className="rounded-full bg-muted p-4 mb-4">
                <UtensilsCrossed className="h-8 w-8 text-muted-foreground" />
              </div>
              <p className="text-lg font-medium">No entries yet</p>
              <p className="text-muted-foreground mb-4">Start logging your food adventures!</p>
              <Button onClick={() => setIsDialogOpen(true)}>
                <Plus className="mr-2 h-4 w-4" />
                Add Your First Entry
              </Button>
            </>
          )}
        </div>
      ) : viewMode === 'map' ? (
        <div className="h-[calc(100vh-280px)] min-h-[400px] rounded-lg overflow-hidden border">
          <MapView
            entries={filteredEntries}
            onSelectEntry={setSelectedEntry}
            selectedEntryId={selectedEntry?.id}
          />
        </div>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filteredEntries.map((entry) => (
            <EntryCard
              key={entry.id}
              entry={entry}
              onEdit={handleEdit}
              onDelete={setDeletingEntry}
            />
          ))}
        </div>
      )}

      <NewEntryDialog
        open={isDialogOpen}
        onOpenChange={(open) => {
          setIsDialogOpen(open);
          if (!open) setEditingEntry(undefined);
        }}
        onSubmit={handleAddEntry}
        editEntry={editingEntry}
      />

      <AlertDialog open={!!deletingEntry} onOpenChange={() => setDeletingEntry(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Entry</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete your entry for &quot;{deletingEntry?.place.name}&quot;? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <EntryPanel
        entry={selectedEntry}
        open={!!selectedEntry}
        onOpenChange={(open) => !open && setSelectedEntry(null)}
        onEdit={handleEdit}
        onDelete={setDeletingEntry}
      />
    </div>
  );
}
