'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { GoogleMap, useJsApiLoader, Marker } from '@react-google-maps/api';
import { JournalEntry } from '@/types';
import { Loader2 } from 'lucide-react';

interface MapViewProps {
  entries: JournalEntry[];
  onSelectEntry: (entry: JournalEntry) => void;
  selectedEntryId?: string;
}

const mapContainerStyle = {
  width: '100%',
  height: '100%',
};

const defaultCenter = {
  lat: 40.7128,
  lng: -74.006,
};

const mapOptions: google.maps.MapOptions = {
  disableDefaultUI: true,
  zoomControl: true,
  mapTypeControl: false,
  streetViewControl: false,
  fullscreenControl: false,
  clickableIcons: false,
  styles: [
    {
      featureType: 'poi.business',
      stylers: [{ visibility: 'off' }],
    },
    {
      featureType: 'poi.attraction',
      stylers: [{ visibility: 'off' }],
    },
  ],
};

export function MapView({ entries, onSelectEntry, selectedEntryId }: MapViewProps) {
  const mapRef = useRef<google.maps.Map | null>(null);
  const [mapLoaded, setMapLoaded] = useState(false);

  const { isLoaded, loadError } = useJsApiLoader({
    googleMapsApiKey: process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY || '',
  });

  const onMapLoad = useCallback((map: google.maps.Map) => {
    mapRef.current = map;
    setMapLoaded(true);
  }, []);

  // Fit bounds to show all markers when entries change
  useEffect(() => {
    if (!mapLoaded || !mapRef.current || entries.length === 0) return;

    const bounds = new google.maps.LatLngBounds();
    entries.forEach((entry) => {
      if (entry.place.lat && entry.place.lng) {
        bounds.extend({ lat: entry.place.lat, lng: entry.place.lng });
      }
    });

    mapRef.current.fitBounds(bounds);

    // Don't zoom in too much for a single marker
    const listener = google.maps.event.addListenerOnce(mapRef.current, 'idle', () => {
      const zoom = mapRef.current?.getZoom();
      if (zoom && zoom > 15) {
        mapRef.current?.setZoom(15);
      }
    });

    return () => {
      google.maps.event.removeListener(listener);
    };
  }, [mapLoaded, entries]);

  if (loadError) {
    return (
      <div className="flex h-full items-center justify-center">
        <div className="text-center">
          <p className="text-destructive">Failed to load Google Maps</p>
          <p className="text-sm text-muted-foreground mt-1">
            Please check your API key configuration
          </p>
        </div>
      </div>
    );
  }

  if (!isLoaded) {
    return (
      <div className="flex h-full items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY) {
    return (
      <div className="flex h-full items-center justify-center">
        <div className="text-center">
          <p className="text-muted-foreground">Google Maps API key not configured</p>
          <p className="text-sm text-muted-foreground mt-1">
            Add NEXT_PUBLIC_GOOGLE_MAPS_API_KEY to your environment
          </p>
        </div>
      </div>
    );
  }

  return (
    <GoogleMap
      mapContainerStyle={mapContainerStyle}
      center={entries.length > 0 ? undefined : defaultCenter}
      zoom={12}
      options={mapOptions}
      onLoad={onMapLoad}
    >
      {entries.map((entry) => (
        <Marker
          key={entry.id}
          position={{ lat: entry.place.lat, lng: entry.place.lng }}
          onClick={() => onSelectEntry(entry)}
          animation={
            selectedEntryId === entry.id
              ? google.maps.Animation.BOUNCE
              : undefined
          }
          title={entry.place.name}
        />
      ))}
    </GoogleMap>
  );
}
