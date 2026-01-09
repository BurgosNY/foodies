export interface Place {
  placeId: string;
  name: string;
  address: string;
  lat: number;
  lng: number;
  types?: string[];
  priceLevel?: number;
  rating?: number;
  phoneNumber?: string;
  website?: string;
  photos?: string[];
}

export interface MenuItem {
  name: string;
  price?: number;
  description?: string;
}

export interface JournalEntry {
  id: string;
  userId: string;
  place: Place;
  visitDate: Date;
  rating: number; // 1-5
  notes: string;
  photos: string[];
  menuItems?: MenuItem[];
  totalSpent?: number;
  tags: string[];
  isPrivate: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface User {
  uid: string;
  email: string | null;
  displayName: string | null;
  photoURL: string | null;
}
