import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const url = searchParams.get('url');
    // Picker API baseUrls require OAuth token (per Google docs)
    const accessToken = request.headers.get('Authorization')?.replace('Bearer ', '');

    if (!url) {
      return NextResponse.json({ error: 'URL required' }, { status: 400 });
    }

    if (!accessToken) {
      return NextResponse.json({ error: 'Access token required' }, { status: 401 });
    }

    // URL should already include size parameters from the caller
    // Picker API requires Authorization header to fetch baseUrl content
    const response = await fetch(url, {
      headers: {
        'Authorization': `Bearer ${accessToken}`,
      },
    });

    if (!response.ok) {
      return NextResponse.json(
        { error: 'Failed to fetch image' },
        { status: response.status }
      );
    }

    const arrayBuffer = await response.arrayBuffer();
    const base64 = Buffer.from(arrayBuffer).toString('base64');
    const contentType = response.headers.get('content-type') || 'image/jpeg';

    return NextResponse.json({
      base64: `data:${contentType};base64,${base64}`,
    });
  } catch (error) {
    console.error('Photo download error:', error);
    return NextResponse.json(
      { error: 'Failed to download photo' },
      { status: 500 }
    );
  }
}
