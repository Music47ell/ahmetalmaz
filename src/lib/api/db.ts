import { type Client, createClient } from '@libsql/client'
import { getTursoAuthToken, getTursoDatabaseUrl } from './env'

let clientPromise: Promise<Client> | null = null
let schemaPromise: Promise<void> | null = null

const CREATE_TABLE = `CREATE TABLE IF NOT EXISTS analytics (
	id INTEGER PRIMARY KEY AUTOINCREMENT,
	timestamp INTEGER NOT NULL,
	title TEXT NOT NULL DEFAULT '',
	slug TEXT NOT NULL DEFAULT '',
	referrer TEXT NOT NULL DEFAULT '',
	status INTEGER NOT NULL DEFAULT 200,
	flag TEXT NOT NULL DEFAULT 'Unknown',
	country TEXT NOT NULL DEFAULT 'Unknown',
	city TEXT NOT NULL DEFAULT 'Unknown',
	latitude REAL,
	longitude REAL
)`

const CREATE_TIMESTAMP_INDEX =
	'CREATE INDEX IF NOT EXISTS analytics_timestamp_idx ON analytics (timestamp)'
const CREATE_SLUG_INDEX =
	'CREATE INDEX IF NOT EXISTS analytics_slug_idx ON analytics (slug)'

export const getDb = (): Promise<Client> => {
	if (!clientPromise) {
		clientPromise = (async () => {
			const url = await getTursoDatabaseUrl()
			if (!url) throw new Error('TURSO_DATABASE_URL is required')

			const authToken = await getTursoAuthToken()
			return createClient(authToken ? { url, authToken } : { url })
		})()
		clientPromise.catch(() => {
			clientPromise = null
		})
	}
	return clientPromise
}

/**
 * Makes sure the `analytics` table exists. Safe to call on every request: it only
 * hits the database the first time it succeeds per process.
 */
export const ensureSchema = (): Promise<void> => {
	if (!schemaPromise) {
		schemaPromise = (async () => {
			const db = await getDb()
			await db.batch(
				[CREATE_TABLE, CREATE_TIMESTAMP_INDEX, CREATE_SLUG_INDEX],
				'write',
			)

			// Existing databases predate the status column: add it once, then
			// backfill the rows the old 404 page wrote. Errors from the probe are
			// surfaced, not swallowed, so a broken migration fails loudly.
			const columns = await db.execute({ sql: 'PRAGMA table_info(analytics)' })
			const hasStatus = columns.rows.some(
				(row) => String(row.name) === 'status',
			)
			if (!hasStatus) {
				await db.execute({
					sql: 'ALTER TABLE analytics ADD COLUMN status INTEGER NOT NULL DEFAULT 200',
				})
				await db.execute({
					sql: `UPDATE analytics SET status = 404 WHERE title = 'Page not found'`,
				})
			}
			await db.execute({
				sql: 'CREATE INDEX IF NOT EXISTS analytics_status_idx ON analytics (status)',
			})
		})()
		schemaPromise.catch(() => {
			schemaPromise = null
		})
	}
	return schemaPromise
}
