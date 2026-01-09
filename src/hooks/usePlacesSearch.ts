'use client';

import { useState, useCallback } from 'react';
import { Place } from '@/types';

interface PlacePrediction {
  place_id: string;
  description: string;
  structured_formatting: {
    main_text: string;
    secondary_text: string;
  };
}

export function usePlacesSearch() {
  const [predictions, setPredictions] = useState<PlacePrediction[]>([]);
  const [loading, setLoading] = useState(false);

  const searchPlaces = useCallback(async (input: string) => {
    if (!input.trim()) {
      setPredictions([]);
      return;
    }

    setLoading(true);
    try {
      const response = await fetch(
        `/api/places/autocomplete?input=${encodeURIComponent(input)}`
      );
      const data = await response.json();
      setPredictions(data.predictions || []);
    } catch (error) {
      console.error('Error searching places:', error);
      setPredictions([]);
    } finally {
      setLoading(false);
    }
  }, []);

  const getPlaceDetails = useCallback(async (placeId: string): Promise<Place | null> => {
    try {
      const response = await fetch(`/api/places/details?placeId=${placeId}`);
      const data = await response.json();

      if (!data.result) return null;

      const result = data.result;
      return {
        placeId: result.place_id,
        name: result.name,
        address: result.formatted_address,
        lat: result.geometry?.location?.lat || 0,
        lng: result.geometry?.location?.lng || 0,
        types: result.types,
        priceLevel: result.price_level,
        rating: result.rating,
        phoneNumber: result.formatted_phone_number,
        website: result.website,
        photos: result.photos?.map((p: { photo_reference: string }) => p.photo_reference) || [],
      };
    } catch (error) {
      console.error('Error getting place details:', error);
      return null;
    }
  }, []);

  const clearPredictions = useCallback(() => {
    setPredictions([]);
  }, []);

  return {
    predictions,
    loading,
    searchPlaces,
    getPlaceDetails,
    clearPredictions,
  };
}
