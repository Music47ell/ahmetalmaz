import type { APIRoute } from 'astro'
import { slugViewsResponse } from '@/lib/api/slugViews'

export const prerender = false

// /api/analytics/views?path=%2Fblog%2Fmy-post
export const GET: APIRoute = (context) =>
	slugViewsResponse(context, context.url.searchParams.get('path'))
