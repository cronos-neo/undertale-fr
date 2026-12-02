import { z } from 'zod';

export const LoginSchema = z.discriminatedUnion('mode', [
  z.object({
    mode: z.literal('guest'),
  }),
  z.object({
    mode: z.literal('credentials').optional(),
    username: z.string().trim().min(1, 'Identifiant requis').max(64),
    password: z.string().min(1, 'Mot de passe requis').max(128),
  }),
]);

export const ModificationItemSchema = z.object({
  lineIndex: z.number().int().min(0),
  oldContent: z.string().optional(),
  newContent: z.string(),
});

export const SaveTranslationSchema = z
  .object({
    filename: z.string().trim().min(1, 'Nom de fichier requis').max(255),
    lineIndex: z.number().int().min(0).optional(),
    content: z.string().optional(),
    modifications: z.array(ModificationItemSchema).optional(),
    source: z.string().max(32).optional(),
  })
  .refine(
    (data) => data.lineIndex !== undefined || (Array.isArray(data.modifications) && data.modifications.length > 0),
    { message: 'Aucune ligne ou modification spécifiée' }
  );

export const AddReportSchema = z.object({
  filename: z.string().trim().min(1).max(255),
  lineIndex: z.coerce.number().int().min(0),
  message: z.string().trim().min(1, 'Message requis').max(2000),
});

export const UpdateReportSchema = z.object({
  id: z.union([z.string().min(1), z.number().int().nonnegative()]),
  status: z.enum(['open', 'pending', 'resolved', 'dismissed', 'fixed']),
  resolution: z.string().max(2000).optional(),
});

export const IssueReportSchema = z.object({
  filename: z.string().trim().min(1).max(255).optional(),
  lineIndex: z.coerce.number().int().min(0).optional(),
  message: z.string().trim().min(1).max(4000),
  reportedBy: z.string().trim().max(64).optional(),
}).passthrough();

export const SuggestionIdParamSchema = z.string().regex(/^\d+$/, 'ID de suggestion invalide');

export function formatZodError(error: z.ZodError): string {
  return error.issues.map((i) => (i.path.length ? `${i.path.join('.')}: ${i.message}` : i.message)).join(' · ');
}
