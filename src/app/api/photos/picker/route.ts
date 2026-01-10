import { NextRequest, NextResponse } from 'next/server';

const PICKER_API_BASE = 'https://photospicker.googleapis.com/v1';

// Create a new picker session
export async function POST(request: NextRequest) {
  try {
    const { accessToken } = await request.json();

    if (!accessToken) {
      return NextResponse.json({ error: 'Access token required' }, { status: 401 });
    }

    const response = await fetch(`${PICKER_API_BASE}/sessions`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      const error = await response.json();
      console.error('[Picker API] Create session error:', error);
      return NextResponse.json(
        { error: error.error?.message || 'Failed to create session' },
        { status: response.status }
      );
    }

    const session = await response.json();
    console.log('[Picker API] Session created:', session.id);
    return NextResponse.json(session);
  } catch (error) {
    console.error('[Picker API] Create session error:', error);
    return NextResponse.json({ error: 'Failed to create session' }, { status: 500 });
  }
}

// Get session status or media items
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const sessionId = searchParams.get('sessionId');
  const action = searchParams.get('action'); // 'status' or 'mediaItems'
  const accessToken = request.headers.get('Authorization')?.replace('Bearer ', '');

  if (!accessToken) {
    return NextResponse.json({ error: 'Access token required' }, { status: 401 });
  }

  if (!sessionId) {
    return NextResponse.json({ error: 'Session ID required' }, { status: 400 });
  }

  try {
    let url = `${PICKER_API_BASE}/sessions/${sessionId}`;
    if (action === 'mediaItems') {
      // mediaItems endpoint uses sessionId as query parameter, not path
      url = `${PICKER_API_BASE}/mediaItems?sessionId=${sessionId}`;
    }

    console.log(`[Picker API] Fetching: ${url}`);

    const response = await fetch(url, {
      headers: {
        'Authorization': `Bearer ${accessToken}`,
      },
    });

    console.log(`[Picker API] Response status: ${response.status}`);

    const text = await response.text();
    console.log(`[Picker API] Response body (first 500 chars): ${text.substring(0, 500)}`);

    if (!response.ok) {
      // Try to parse as JSON, fallback to text
      try {
        const error = JSON.parse(text);
        console.error(`[Picker API] ${action} error:`, error);
        return NextResponse.json(
          { error: error.error?.message || `Failed to get ${action}` },
          { status: response.status }
        );
      } catch {
        console.error(`[Picker API] ${action} error (non-JSON):`, text.substring(0, 200));
        return NextResponse.json(
          { error: `Google API error: ${response.status}` },
          { status: response.status }
        );
      }
    }

    const data = JSON.parse(text);
    return NextResponse.json(data);
  } catch (error) {
    console.error(`[Picker API] ${action} error:`, error);
    return NextResponse.json({ error: `Failed to get ${action}` }, { status: 500 });
  }
}
