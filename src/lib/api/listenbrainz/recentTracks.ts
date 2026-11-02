import type { TrackInfo } from '../types'
import { getLastfmApiKey, getUsername } from '../env'
import { logError } from '../utils/helpers'

// Used when no cover art is available from any source.
const PLACEHOLDER_IMAGE = '/images/others/black-square.png'

// Last.fm serves this exact image (all sizes) for releases it has no artwork for, so it
// must never be used as a real cover.
const LASTFM_PLACEHOLDER_HASH = '2a96cbd8b46e442fc41c2b86b821562f'

const isRealArtwork = (url: string | undefined): url is string =>
	Boolean(url) && !url.includes(LASTFM_PLACEHOLDER_HASH)

// Last.fm sometimes returns a `.png` URL for artwork that only exists as `.jpg`
// (the hash is identical), which 404s. The component retries with this variant before
// giving up on the image.
const toJpgVariant = (url: string) => url.replace(/\.png$/i, '.jpg')

// Cover Art Archive is content addressed by MusicBrainz release id, so the browser and
// any CDN in between can cache it forever.
const coverArtUrl = (releaseMbid: string) =>
	`https://coverartarchive.org/release/${releaseMbid}/front-250`

type ListenRecord = {
	track_metadata: {
		artist_name: string
		track_name: string
		mbid_mapping?: {
			recording_mbid?: string
			release_mbid?: string
			caa_release_mbid?: string
			artists?: { artist_credit_name?: string }[]
		}
	}
}

type ListenFeedback = {
	recording_mbid: string
	score: number
}

export const getRecentTracks = async (): Promise<TrackInfo[]> => {
	try {
		const username = await getUsername()
		const lastfmApiKey = await getLastfmApiKey()

		const res = await fetch(
			`https://api.listenbrainz.org/1/user/${username}/listens?count=10`,
		)

		if (!res.ok) {
			logError(`Failed to fetch recent tracks: ${res.statusText}`)
			return []
		}

		const { payload } = (await res.json()) as {
			payload: { listens: ListenRecord[] }
		}

		const tracks: TrackInfo[] = payload.listens.map((record: ListenRecord) => {
			const meta = record.track_metadata
			const mbidMapping = meta.mbid_mapping || {}
			// `caa_release_mbid` is the release that actually carries cover art; it is
			// not always present, so fall back to the mapped release.
			const releaseMbid =
				mbidMapping.caa_release_mbid || mbidMapping.release_mbid || ''

			// ListenBrainz listens never carry an image, so Last.fm artwork is fetched
			// separately below. It is required even when a Cover Art Archive URL exists,
			// because having a release id does not mean CAA has a scanned cover.
			return {
				artist:
					mbidMapping.artists?.[0]?.artist_credit_name || meta.artist_name,
				title: meta.track_name,
				image: releaseMbid ? coverArtUrl(releaseMbid) : PLACEHOLDER_IMAGE,
				preview: '',
				mbid: mbidMapping.recording_mbid || '',
				release_mbid: releaseMbid,
				love: false,
			}
		})

		const mbids = tracks.map((t) => t.mbid).filter(Boolean)

		if (mbids.length > 0) {
			try {
				const feedbackUrl =
					`https://api.listenbrainz.org/1/feedback/user/${username}` +
					`/get-feedback-for-recordings?recording_mbids=${mbids.join(',')}`

				const feedbackRes = await fetch(feedbackUrl)

				if (feedbackRes.ok) {
					const feedbackData = (await feedbackRes.json()) as {
						feedback: ListenFeedback[]
					}
					const feedbackMap = new Map<string, boolean>(
						feedbackData.feedback.map((f: ListenFeedback) => [
							f.recording_mbid,
							f.score === 1,
						]),
					)

					tracks.forEach((track) => {
						const mbid = track.mbid
						if (mbid && feedbackMap.has(mbid)) {
							track.love = feedbackMap.get(mbid) ?? false
						}
					})
				}
			} catch (err) {
				logError('Error fetching feedback data', err)
			}
		}

		await Promise.all(
			tracks.map(async (track) => {
				// 30 second preview from Deezer. Album art deliberately does NOT come from
				// Deezer: its image CDN returns 403, so only the preview URL is used.
				try {
					const query = encodeURIComponent(`${track.title} ${track.artist}`)
					const deezerRes = await fetch(
						`https://api.deezer.com/search/track?q=${query}&limit=1`,
					)

					if (deezerRes.ok) {
						const deezerData = await deezerRes.json()
						const preview = deezerData.data?.[0]?.preview
						if (typeof preview === 'string' && preview.startsWith('https://')) {
							track.preview = preview
						}
					}
				} catch (err) {
					logError(
						`Error fetching Deezer preview for ${track.artist} - ${track.title}`,
						err,
					)
				}

				try {
					const lastfmUrl =
						`https://ws.audioscrobbler.com/2.0/?method=track.getInfo` +
						`&api_key=${lastfmApiKey}` +
						`&artist=${encodeURIComponent(track.artist)}` +
						`&track=${encodeURIComponent(track.title)}` +
						`&username=${username}&format=json`

					const lastfmRes = await fetch(lastfmUrl)

					// Cover art is attempted even when the playcount lookup fails.
					if (lastfmRes.ok) {
						const lastfmData = await lastfmRes.json()

						const userPlaycount = lastfmData.track?.userplaycount
						if (userPlaycount != null) {
							track.lastfmPlaycount = Number(userPlaycount)
						}

						// Last.fm supplies the fallback artwork for every track: CAA may
						// 404 for a release. Its generic placeholder is never accepted.
						const images: { size: string; '#text': string }[] =
							lastfmData.track?.album?.image ?? []
						const best = images.find((image) => image.size === 'extralarge')
						if (isRealArtwork(best?.['#text'])) {
							track.fallbackImage = best['#text']
							// No release id means no CAA URL; use it directly.
							if (track.image === PLACEHOLDER_IMAGE) {
								track.image = best['#text']
							}
						}
					}
				} catch (err) {
					logError(
						`Error fetching Last.fm data for ${track.artist} - ${track.title}`,
						err,
					)
				}
			}),
		)

		return tracks
	} catch (err) {
		logError('Error fetching recent tracks', err)
		return []
	}
}
