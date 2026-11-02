import { getUsername } from '../env'
import { logError } from '../utils/helpers'

export const getNowPlaying = async () => {
	const username = await getUsername()
	const endpoint = `https://api.listenbrainz.org/1/user/${username}/playing-now`

	try {
		const res = await fetch(endpoint)
		const { payload } = await res.json()

		if (!payload.listens?.length) return { isPlaying: false }

		const track = payload.listens[0].track_metadata
		const mbid = track.additional_info?.recording_mbid || ''

		const trackInfo = {
			artist: track.artist_name,
			title: track.track_name,
			// ListenBrainz "playing now" carries no release id, so there is no curated
			// cover to link to; the component renders the placeholder instead.
			image: '',
			preview: '',
			isPlaying: true,
			love: false,
			mbid,
		}

		if (mbid) {
			try {
				const feedbackRes = await fetch(
					`https://api.listenbrainz.org/1/feedback/user/${username}/get-feedback-for-recordings?recording_mbids=${mbid}`,
				)
				if (feedbackRes.ok) {
					const feedbackData = await feedbackRes.json()
					if (feedbackData.feedback?.length) {
						trackInfo.love = feedbackData.feedback[0].score === 1
					}
				}
			} catch (err) {
				logError('Error fetching track feedback:', err)
			}
		}

		// 30 second preview from Deezer. Only the preview URL is used: Deezer's cover
		// image CDN returns 403, so artwork is not requested from it.
		try {
			const query = encodeURIComponent(`${trackInfo.title} ${trackInfo.artist}`)
			const deezerRes = await fetch(
				`https://api.deezer.com/search/track?q=${query}&limit=1`,
			)
			if (deezerRes.ok) {
				const deezerData = await deezerRes.json()
				const preview = deezerData.data?.[0]?.preview
				if (typeof preview === 'string' && preview.startsWith('https://')) {
					trackInfo.preview = preview
				}
			}
		} catch (err) {
			logError('Error fetching Deezer preview for now playing track:', err)
		}

		return trackInfo
	} catch (err) {
		logError('Error fetching now playing track:', err)
		return { isPlaying: false }
	}
}
