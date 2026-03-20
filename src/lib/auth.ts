import { betterAuth } from "better-auth";
import { nextCookies } from "better-auth/next-js";
import { Pool } from "pg";
import postgres from "postgres";

// pg.Pool for better-auth (Kysely-compatible)
const pool = new Pool({ connectionString: process.env.DATABASE_URL! });

// postgres.js for callbacks (profile insertion)
const sql = postgres(process.env.DATABASE_URL!);

export const auth = betterAuth({
  database: pool,
  user: {
    additionalFields: {
      name: { type: "string", required: false },
    },
  },
  emailAndPassword: {
    enabled: true,
    requireEmailVerification: false,
  },
  socialProviders: {
    google: {
      clientId: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
    },
  },
  basePath: "/pulse-reader/api/auth",
  trustedOrigins: [
    "https://app.taketakeia.com.br",
    "http://localhost:3000",
  ],
  plugins: [nextCookies()],
  callbacks: {
    user: {
      created: async ({ user }: { user: { id: string; email: string; name?: string | null } }) => {
        // Criar profile automaticamente ao registrar
        await sql`
          INSERT INTO profiles (id, email, name, trial_ends_at)
          VALUES (
            ${user.id}::uuid,
            ${user.email},
            ${user.name ?? null},
            NOW() + INTERVAL '7 days'
          )
          ON CONFLICT (id) DO NOTHING
        `;
      },
    },
  },
});

export type Session = typeof auth.$Infer.Session;
