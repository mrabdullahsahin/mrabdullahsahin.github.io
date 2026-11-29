import { glob } from 'astro/loaders'
import { defineCollection, reference } from 'astro:content'
import { z } from 'astro/zod'

/** YYYY, YYYY-MM or YYYY-MM-DD */
const partialDate = z
  .union([z.string(), z.number(), z.date()])
  .transform((v) => (v instanceof Date ? v.toISOString().slice(0, 10) : String(v)))
  .pipe(z.string().regex(/^\d{4}(-\d{2}(-\d{2})?)?$/, 'Tarih YYYY, YYYY-AA veya YYYY-AA-GG olmalı'))

const writing = defineCollection({
  loader: glob({
    pattern: '**/*.{md,mdx}',
    base: './src/content/writing',
  }),
  schema: z.object({
    title: z.string(),
    titleTr: z.string(),
    date: z.string(),
    category: z.string(),
    categoryTr: z.string(),
    /** Optional: computed from the text when omitted. */
    readTime: z.number().optional(),
    description: z.string(),
    descriptionTr: z.string(),
    /** Projects this post is about; it is listed on their detail pages. */
    projects: z.array(reference('projects')).default([]),
    draft: z.boolean().default(false),
  }),
})

const projects = defineCollection({
  loader: glob({
    pattern: '**/*.{md,mdx}',
    base: './src/content/projects',
  }),
  schema: z.object({
    name: z.string(),
    years: z.string(),
    /** live · acquired (sold) · paused · sunset (closed) · failed · open-source */
    status: z.enum(['live', 'acquired', 'open-source', 'paused', 'sunset', 'failed']),
    statusLabel: z.string().optional(),
    statusLabelTr: z.string().optional(),
    description: z.string(),
    descriptionTr: z.string(),
    /** When it started / ended. Drive the timeline and the automatic log entries. */
    start: partialDate.optional(),
    end: partialDate.optional(),
    /** Public GitHub repository, "owner/name". Enables the code-history section. */
    repo: z.string().regex(/^[\w.-]+\/[\w.-]+$/).optional(),
    url: z.url().optional(),
    /** Shown in the hero as "currently working on". */
    current: z.boolean().default(false),
    stack: z.string().optional(),
    role: z.string().optional(),
    roleTr: z.string().optional(),
    statusValue: z.string().optional(),
    statusValueTr: z.string().optional(),
    timeline: z
      .array(
        z.object({
          date: z.string(),
          dateTr: z.string().optional(),
          en: z.string(),
          tr: z.string(),
          mark: z.boolean().default(false),
        }),
      )
      .default([]),
    order: z.number().default(99),
    draft: z.boolean().default(false),
  }),
})

/**
 * Günlük / log: one small Markdown file per entry.
 * src/content/log/2026-11-26-yeni-ozellik.md
 */
const log = defineCollection({
  loader: glob({
    pattern: '**/[^_]*.{md,mdx}',
    base: './src/content/log',
  }),
  schema: z.object({
    date: partialDate,
    kind: z.enum(['launch', 'feature', 'sold', 'close', 'learn', 'life', 'note']).default('note'),
    /** Optional: the project this entry belongs to (file name in src/content/projects). */
    project: reference('projects').optional(),
    tr: z.string(),
    en: z.string().optional(),
    link: z.url().optional(),
    draft: z.boolean().default(false),
  }),
})

export const collections = { writing, projects, log }
