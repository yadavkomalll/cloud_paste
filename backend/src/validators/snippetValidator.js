import { z } from 'zod'
import { env } from '../config/env.js'

export const SUPPORTED_LANGUAGES = [
  'text',
  'javascript',
  'python',
  'java',
  'c',
  'cpp',
  'html',
  'css',
  'json',
  'yaml',
  'bash',
  'sql',
  'dockerfile',
  'hcl',
]

export const SUPPORTED_EXPIRATIONS = ['10min', '1hour', '24hours', '7days', 'never']

export const createSnippetSchema = z.object({
  title: z
    .string()
    .trim()
    .max(150, 'Title must be 150 characters or fewer.')
    .optional()
    .transform((val) => (val && val.length > 0 ? val : null)),
  content: z
    .string({ required_error: 'Snippet content is required.' })
    .refine((val) => val.trim().length > 0, {
      message: 'Snippet content cannot be empty.',
    })
    .refine(
      (val) => Buffer.byteLength(val, 'utf8') <= env.maxContentBytes,
      {
        message: `Snippet content exceeds maximum size of ${env.maxContentBytes} bytes.`,
        params: { code: 'PAYLOAD_TOO_LARGE' },
      },
    ),
  language: z
    .enum(SUPPORTED_LANGUAGES, {
      errorMap: () => ({ message: 'Unsupported programming language.' }),
    })
    .default('text'),
  expiration: z
    .enum(SUPPORTED_EXPIRATIONS, {
      errorMap: () => ({ message: 'Unsupported expiration period.' }),
    })
    .default('24hours'),
  password: z
    .string()
    .min(4, 'Optional password must be at least 4 characters.')
    .max(128, 'Password must be 128 characters or fewer.')
    .optional(),
})

export const snippetIdParamSchema = z.object({
  id: z.string().uuid('Invalid snippet identifier.'),
})

export const unlockSnippetSchema = z.object({
  password: z
    .string({ required_error: 'Password is required.' })
    .min(1, 'Password is required.')
    .max(128, 'Password is too long.'),
})
