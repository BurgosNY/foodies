import { NextRequest, NextResponse } from 'next/server';
import Anthropic from '@anthropic-ai/sdk';

const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
});

export async function POST(request: NextRequest) {
  try {
    const { imageBase64, imageType, parseType } = await request.json();

    if (!imageBase64) {
      return NextResponse.json({ error: 'Image is required' }, { status: 400 });
    }

    if (!process.env.ANTHROPIC_API_KEY) {
      return NextResponse.json(
        { error: 'Anthropic API key not configured' },
        { status: 500 }
      );
    }

    let prompt = '';
    if (parseType === 'menu') {
      prompt = `Analyze this menu image and extract all the items with their prices.
Return a JSON object with this structure:
{
  "items": [
    { "name": "Item name", "price": 12.99, "description": "optional description" }
  ]
}
Only return valid JSON, no other text.`;
    } else if (parseType === 'bill') {
      prompt = `Analyze this receipt/bill image and extract the items and total.
Return a JSON object with this structure:
{
  "items": [
    { "name": "Item name", "price": 12.99 }
  ],
  "subtotal": 50.00,
  "tax": 4.50,
  "tip": 10.00,
  "total": 64.50,
  "restaurantName": "Restaurant Name if visible"
}
Only return valid JSON, no other text.`;
    } else {
      prompt = `Describe what you see in this food-related image. If it's a dish, describe it in detail.`;
    }

    const mediaType = imageType || 'image/jpeg';

    const response = await anthropic.messages.create({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 1024,
      messages: [
        {
          role: 'user',
          content: [
            {
              type: 'image',
              source: {
                type: 'base64',
                media_type: mediaType as 'image/jpeg' | 'image/png' | 'image/gif' | 'image/webp',
                data: imageBase64,
              },
            },
            {
              type: 'text',
              text: prompt,
            },
          ],
        },
      ],
    });

    const textContent = response.content.find((c) => c.type === 'text');
    const resultText = textContent && 'text' in textContent ? textContent.text : '';

    // Try to parse as JSON if it's a structured response
    if (parseType === 'menu' || parseType === 'bill') {
      try {
        const parsed = JSON.parse(resultText);
        return NextResponse.json({ result: parsed });
      } catch {
        return NextResponse.json({ result: { raw: resultText } });
      }
    }

    return NextResponse.json({ result: { description: resultText } });
  } catch (error) {
    console.error('Image parsing error:', error);
    return NextResponse.json(
      { error: 'Failed to parse image' },
      { status: 500 }
    );
  }
}
