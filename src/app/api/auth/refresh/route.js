// src/app/api/auth/refresh/route.js
// Handles JWT token refresh for the application.
// Called by apiClient.js when a 401 is received.

export async function POST(request) {
  try {
  const { refreshToken } = await request.json();
  
  if (!refreshToken) {
  return new Response(JSON.stringify({ error: 'Refresh token required' }), {
  status: 400,
  headers: { 'Content-Type': 'application/json' },
  });
  }

  // Call backend to refresh the token
  const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:5001';
  const response = await fetch(`${API_BASE}/api/auth/refresh`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ refreshToken }),
  });

  if (!response.ok) {
  return new Response(JSON.stringify({ error: 'Token refresh failed' }), {
  status: response.status,
  headers: { 'Content-Type': 'application/json' },
  });
  }

  const data = await response.json();
  
  return new Response(JSON.stringify(data), {
  status: 200,
  headers: {
  'Content-Type': 'application/json',
  'Set-Cookie': `refresh_token=${data.refreshToken}; HttpOnly; Secure; SameSite=Strict; Path=/`,
  },
  });
  } catch (error) {
  return new Response(JSON.stringify({ error: 'Internal server error' }), {
  status: 500,
  headers: { 'Content-Type': 'application/json' },
  });
  }
}
