import { getSecret } from 'astro:env/server'

// One account name for every service. It is lowercase because Open Library's
// `/people/{username}/` path is case sensitive and 404s on any other casing; every
// other consumer (ListenBrainz, Last.fm, MonkeyType, CodeStats, GitHub) is case
// insensitive, so a single lowercase value works everywhere.
export const getUsername = () => getSecret('USERNAME')
export const getTursoDatabaseUrl = () => getSecret('TURSO_DATABASE_URL')
export const getTursoAuthToken = () => getSecret('TURSO_AUTH_TOKEN')
export const getSteamApiKey = () => getSecret('STEAM_API_KEY')
export const getSteamUserId = () => getSecret('STEAM_USER_ID')
export const getMonkeytypeApiKey = () => getSecret('MONKEYTYPE_API_KEY')
export const getMonkeytypeUsername = () => getSecret('USERNAME')
export const getSimklClientId = () => getSecret('SIMKL_CLIENT_ID')
export const getSimklUserId = () => getSecret('SIMKL_USER_ID')
export const getSimklAccessToken = () => getSecret('SIMKL_ACCESS_TOKEN')
export const getLastfmApiKey = () => getSecret('LASTFM_API_KEY')
export const getOpenLibraryUsername = () => getSecret('USERNAME')
