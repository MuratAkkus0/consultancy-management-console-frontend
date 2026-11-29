import { createAuthClient } from "better-auth/react";
import { inferAdditionalFields } from "better-auth/client/plugins";
import { adminClient } from "better-auth/client/plugins";

const backendURL = process.env.NEXT_PUBLIC_BACKEND_URL?.replace(/\/+$/, "");
const siteURL = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/+$/, "");

function getBaseURL(): string {
  if (typeof window !== "undefined") return window.location.origin;
  return siteURL || backendURL || "";
}

function createConfiguredClient() {
  return createAuthClient({
    baseURL: getBaseURL(),
    plugins: [
      adminClient(),
      inferAdditionalFields({
        user: {
          firstName: { type: "string", required: true, input: true },
          lastName: { type: "string", required: true, input: true },
          birthDate: { type: "date", required: false, input: true },
          gender: { type: "string", required: false, input: true },
          role: {
            type: "string",
            required: false,
            input: false,
            defaultValue: "student",
          },
          phone: { type: "string", required: false, input: true },
          preferredLanguage: {
            type: "string",
            required: false,
            input: true,
            defaultValue: "tr",
          },
          timezone: { type: "string", required: false, input: true },
          status: {
            type: "string",
            required: false,
            input: false,
            defaultValue: "active",
          },
        },
      }),
    ],
  });
}

type AuthApi = Pick<
  ReturnType<typeof createConfiguredClient>,
  | "signIn"
  | "signUp"
  | "signOut"
  | "useSession"
  | "requestPasswordReset"
  | "resetPassword"
>;

function createUnconfiguredClient(): AuthApi {
  const unavailable = async () => ({
    data: null,
    error: {
      status: 503,
      statusText: "Backend not configured",
      message: "NEXT_PUBLIC_BACKEND_URL is not set",
    },
  });

  return {
    signIn: { email: unavailable },
    signUp: { email: unavailable },
    signOut: unavailable,
    useSession: () => ({
      data: null,
      isPending: false,
      isRefetching: false,
      error: null,
      refetch: () => {},
    }),
    requestPasswordReset: unavailable,
    resetPassword: unavailable,
  } as unknown as AuthApi;
}

const client: AuthApi = backendURL
  ? createConfiguredClient()
  : createUnconfiguredClient();

export const {
  signIn,
  signUp,
  signOut,
  useSession,
  requestPasswordReset,
  resetPassword,
} = client;
