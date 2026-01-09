'use client';

import { useState, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Camera, Upload, X, Loader2, FileText, Receipt } from 'lucide-react';
import { cn } from '@/lib/utils';
import Image from 'next/image';

interface ImageUploadProps {
  images: string[];
  onImagesChange: (images: string[]) => void;
  onParseMenu?: (result: ParseResult) => void;
  onParseBill?: (result: ParseResult) => void;
}

interface ParseResult {
  items?: Array<{ name: string; price?: number; description?: string }>;
  total?: number;
  subtotal?: number;
  tax?: number;
  tip?: number;
  restaurantName?: string;
  raw?: string;
  description?: string;
}

export function ImageUpload({ images, onImagesChange, onParseMenu, onParseBill }: ImageUploadProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [parsing, setParsing] = useState<'menu' | 'bill' | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = async (files: FileList | null) => {
    if (!files) return;

    const newImages: string[] = [];
    for (const file of Array.from(files)) {
      if (file.type.startsWith('image/')) {
        const base64 = await fileToBase64(file);
        newImages.push(base64);
      }
    }
    onImagesChange([...images, ...newImages]);
  };

  const fileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = reject;
    });
  };

  const removeImage = (index: number) => {
    const newImages = [...images];
    newImages.splice(index, 1);
    onImagesChange(newImages);
  };

  const parseImage = async (imageIndex: number, parseType: 'menu' | 'bill') => {
    const image = images[imageIndex];
    if (!image) return;

    setParsing(parseType);
    try {
      const base64Data = image.split(',')[1];
      const imageType = image.split(';')[0].split(':')[1];

      const response = await fetch('/api/parse-image', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: base64Data,
          imageType,
          parseType,
        }),
      });

      const data = await response.json();

      if (parseType === 'menu' && onParseMenu) {
        onParseMenu(data.result);
      } else if (parseType === 'bill' && onParseBill) {
        onParseBill(data.result);
      }
    } catch (error) {
      console.error('Error parsing image:', error);
    } finally {
      setParsing(null);
    }
  };

  return (
    <div className="space-y-4">
      <div
        className={cn(
          'relative rounded-lg border-2 border-dashed p-6 transition-colors',
          isDragging ? 'border-primary bg-primary/5' : 'border-muted-foreground/25',
          'hover:border-primary/50'
        )}
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragging(false);
          handleFileSelect(e.dataTransfer.files);
        }}
      >
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept="image/*"
          className="hidden"
          onChange={(e) => handleFileSelect(e.target.files)}
        />
        <div className="flex flex-col items-center gap-2 text-center">
          <div className="rounded-full bg-muted p-3">
            <Camera className="h-6 w-6 text-muted-foreground" />
          </div>
          <div>
            <p className="font-medium">Drop images here or click to upload</p>
            <p className="text-sm text-muted-foreground">
              Photos of your food, menu, or receipt
            </p>
          </div>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => fileInputRef.current?.click()}
          >
            <Upload className="mr-2 h-4 w-4" />
            Choose Files
          </Button>
        </div>
      </div>

      {images.length > 0 && (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
          {images.map((image, index) => (
            <Card key={index} className="group relative aspect-square overflow-hidden">
              <Image
                src={image}
                alt={`Upload ${index + 1}`}
                fill
                className="object-cover"
              />
              <div className="absolute inset-0 bg-black/0 transition-colors group-hover:bg-black/40" />
              <div className="absolute inset-0 flex items-center justify-center gap-1 opacity-0 transition-opacity group-hover:opacity-100">
                {onParseMenu && (
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    onClick={() => parseImage(index, 'menu')}
                    disabled={parsing !== null}
                    title="Parse as menu"
                  >
                    {parsing === 'menu' ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <FileText className="h-4 w-4" />
                    )}
                  </Button>
                )}
                {onParseBill && (
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    onClick={() => parseImage(index, 'bill')}
                    disabled={parsing !== null}
                    title="Parse as receipt"
                  >
                    {parsing === 'bill' ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Receipt className="h-4 w-4" />
                    )}
                  </Button>
                )}
              </div>
              <button
                type="button"
                onClick={() => removeImage(index)}
                className="absolute right-2 top-2 rounded-full bg-destructive p-1 text-destructive-foreground opacity-0 transition-opacity group-hover:opacity-100"
              >
                <X className="h-4 w-4" />
              </button>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
