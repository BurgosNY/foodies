'use client';

import { useState } from 'react';
import { Star } from 'lucide-react';
import { cn } from '@/lib/utils';

interface StarRatingProps {
  value: number;
  onChange?: (value: number) => void;
  readonly?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

export function StarRating({ value, onChange, readonly = false, size = 'md' }: StarRatingProps) {
  const [hoverValue, setHoverValue] = useState(0);

  const sizeClasses = {
    sm: 'h-4 w-4',
    md: 'h-5 w-5',
    lg: 'h-6 w-6',
  };

  const displayValue = hoverValue || value;

  const handleClick = (rating: number) => {
    if (!readonly && onChange) {
      onChange(rating);
    }
  };

  const getStarFill = (star: number): 'full' | 'half' | 'empty' => {
    if (displayValue >= star) return 'full';
    if (displayValue >= star - 0.5) return 'half';
    return 'empty';
  };

  return (
    <div className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((star) => {
        const fill = getStarFill(star);
        return (
          <div
            key={star}
            className={cn(
              'relative transition-transform',
              !readonly && 'hover:scale-110 cursor-pointer',
              readonly && 'cursor-default'
            )}
          >
            {/* Background star (empty) */}
            <Star
              className={cn(
                sizeClasses[size],
                'fill-transparent text-muted-foreground/50'
              )}
            />
            {/* Filled overlay */}
            {fill !== 'empty' && (
              <div
                className="absolute inset-0 overflow-hidden"
                style={{ width: fill === 'half' ? '50%' : '100%' }}
              >
                <Star
                  className={cn(
                    sizeClasses[size],
                    'fill-amber-400 text-amber-400'
                  )}
                />
              </div>
            )}
            {/* Click zones for half/full stars */}
            {!readonly && (
              <>
                <button
                  type="button"
                  onClick={() => handleClick(star - 0.5)}
                  onMouseEnter={() => setHoverValue(star - 0.5)}
                  onMouseLeave={() => setHoverValue(0)}
                  className="absolute inset-y-0 left-0 w-1/2"
                  aria-label={`Rate ${star - 0.5} stars`}
                />
                <button
                  type="button"
                  onClick={() => handleClick(star)}
                  onMouseEnter={() => setHoverValue(star)}
                  onMouseLeave={() => setHoverValue(0)}
                  className="absolute inset-y-0 right-0 w-1/2"
                  aria-label={`Rate ${star} stars`}
                />
              </>
            )}
          </div>
        );
      })}
    </div>
  );
}
