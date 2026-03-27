import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { createRouteHandlerSupabaseClient } from '@/lib/supabase-server';
import { PENDING_POLICY_COOKIE } from '@/lib/generated-policy';

export const dynamic = 'force-dynamic';

export async function GET(request) {
  const requestUrl = new URL(request.url);
  const code = requestUrl.searchParams.get('code');
  const hasPendingPolicy =
    requestUrl.searchParams.get('pendingPolicy') === 'true' ||
    request.cookies.get(PENDING_POLICY_COOKIE)?.value === 'true';
  const nextPath = hasPendingPolicy ? '/output' : '/dashboard';

  if (!code) {
    const response = NextResponse.redirect(new URL('/auth/login', request.url));
    response.cookies.set(PENDING_POLICY_COOKIE, '', { path: '/', maxAge: 0 });
    return response;
  }

  const supabase = await createRouteHandlerSupabaseClient();
  const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code);

  if (exchangeError) {
    console.error('Auth callback exchange error:', exchangeError.message);
    const response = NextResponse.redirect(new URL('/auth/login', request.url));
    response.cookies.set(PENDING_POLICY_COOKIE, '', { path: '/', maxAge: 0 });
    return response;
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    const response = NextResponse.redirect(new URL('/auth/login', request.url));
    response.cookies.set(PENDING_POLICY_COOKIE, '', { path: '/', maxAge: 0 });
    return response;
  }

  const { data: existingProfile } = await supabaseAdmin
    .from('users')
    .select('plan, full_name, email, avatar_url')
    .eq('id', user.id)
    .maybeSingle();

  const profilePayload = {
    id: user.id,
    plan: existingProfile?.plan || 'free',
    full_name: user.user_metadata?.full_name || existingProfile?.full_name || null,
    email: user.email || existingProfile?.email || null,
    avatar_url: user.user_metadata?.avatar_url || existingProfile?.avatar_url || null,
  };

  const { error } = await supabaseAdmin
    .from('users')
    .upsert(profilePayload, { onConflict: 'id' });

  if (error) {
    console.error('Profile sync error:', error.message);
  }

  const response = NextResponse.redirect(new URL(nextPath, request.url));
  response.cookies.set(PENDING_POLICY_COOKIE, '', { path: '/', maxAge: 0 });
  return response;
}
