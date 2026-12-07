/**
 * Shapes for the JSON Resume at src/data/resume/index.json.
 * Only the parts the site reads are typed here.
 */
export interface ResumeProject {
	name: string
	hidden?: boolean
	description: string
	website: { url: string }
}

export interface ResumeExperience {
	hidden?: boolean
	company: string
	position: string
	location: string
	period: string
	dates: { start: string; end: string | null; present: boolean }
}

export interface ResumeSkillGroup {
	name: string
	keywords: string[]
}

export interface ResumeCertification {
	title: string
	issuer: string
	date: string
	website: { url: string }
}

export interface ResumePublication {
	title: string
	date: string
	website: { url: string }
}

export interface ResumeVolunteer {
	organization: string
	location: string
	period: string
	description: string
}

export interface ResumeReference {
	name: string
	position: string
	website: { url: string }
}

export interface ResumeData {
	basics: {
		name: string
		headline: string
		email?: string
		location: string
		customFields: { text: string; link: string }[]
	}
	summary: { content: string }
	sections: {
		experience: { items: ResumeExperience[] }
		education: { items: { school: string; area: string }[] }
		projects: { items: ResumeProject[] }
		skills: { items: ResumeSkillGroup[] }
		languages: { items: { language: string; fluency: string }[] }
		certifications: { items: ResumeCertification[] }
		publications: { items: ResumePublication[] }
		volunteer: { items: ResumeVolunteer[] }
		references: { items: ResumeReference[] }
	}
}
