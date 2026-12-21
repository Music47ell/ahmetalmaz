/**
 * Canonical section order for the resume, following the order most commonly
 * expected by recruiters and applicant tracking systems worldwide:
 * summary, experience, education, skills, projects, certifications,
 * languages, publications, volunteering and references.
 *
 * Shared by the generated PDF and the /resume page so both stay in sync.
 */
export const RESUME_SECTION_ORDER = [
	'summary',
	'experience',
	'education',
	'skills',
	'projects',
	'certifications',
	'languages',
	'publications',
	'volunteer',
	'references',
] as const

export type ResumeSectionKey = (typeof RESUME_SECTION_ORDER)[number]
