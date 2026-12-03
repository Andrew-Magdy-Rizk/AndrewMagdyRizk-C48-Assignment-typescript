import { z } from 'zod';
const schema = z.object({ PORT: z.coerce.number().default(3000), MONGODB_URI: z.string().url(), REDIS_URL: z.string().url().optional(), ACCESS_TOKEN_SECRET: z.string().min(32), REFRESH_TOKEN_SECRET: z.string().min(32), AWS_REGION: z.string().optional(), S3_BUCKET: z.string().optional(), ADMIN_NAME: z.string().optional(), ADMIN_EMAIL: z.string().email().optional(), ADMIN_PASSWORD: z.string().min(8).optional(), ADMIN_PHONE: z.string().optional(), ADMIN_AGE: z.coerce.number().optional() });
export const env = schema.parse(process.env);
