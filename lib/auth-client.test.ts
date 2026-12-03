// auth-client picks its implementation at import time from the environment,
// so each test loads a fresh copy of the module.
const createAuthClient = jest.fn();

jest.mock("better-auth/react", () => ({ createAuthClient: (opts: unknown) => createAuthClient(opts) }));
jest.mock("better-auth/client/plugins", () => ({
  adminClient: () => ({ id: "admin" }),
  inferAdditionalFields: () => ({ id: "fields" }),
}));

const ENV = process.env;

function load(env: Record<string, string | undefined>) {
  process.env = { ...ENV, ...env };
  let mod: typeof import("./auth-client") | undefined;
  jest.isolateModules(() => {
    // Fresh module instance per test; isolateModules needs a synchronous require.
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    mod = require("./auth-client");
  });
  return mod!;
}

afterEach(() => {
  process.env = ENV;
  createAuthClient.mockReset();
});

describe("without NEXT_PUBLIC_BACKEND_URL", () => {
  it("never creates a real client and answers every call with a 503 error", async () => {
    const auth = load({ NEXT_PUBLIC_BACKEND_URL: undefined });

    expect(createAuthClient).not.toHaveBeenCalled();
    const unavailable = {
      data: null,
      error: { status: 503, statusText: "Backend not configured", message: "NEXT_PUBLIC_BACKEND_URL is not set" },
    };
    await expect(auth.signIn.email({ email: "a@b.c", password: "x" })).resolves.toEqual(unavailable);
    await expect(auth.signUp.email({ email: "a@b.c", password: "x", name: "A" } as never)).resolves.toEqual(unavailable);
    await expect(auth.signOut()).resolves.toEqual(unavailable);
    await expect(auth.requestPasswordReset({ email: "a@b.c" })).resolves.toEqual(unavailable);
    await expect(auth.resetPassword({ newPassword: "x", token: "t" })).resolves.toEqual(unavailable);
  });

  it("reports a signed-out, settled session", () => {
    const auth = load({ NEXT_PUBLIC_BACKEND_URL: undefined });
    expect(auth.useSession()).toMatchObject({ data: null, isPending: false, error: null });
  });
});

describe("with NEXT_PUBLIC_BACKEND_URL", () => {
  it("creates the client against the browser origin so cookies stay same-site", () => {
    const signIn = { email: jest.fn() };
    createAuthClient.mockReturnValue({
      signIn,
      signUp: {},
      signOut: jest.fn(),
      useSession: jest.fn(),
      requestPasswordReset: jest.fn(),
      resetPassword: jest.fn(),
    });

    const auth = load({ NEXT_PUBLIC_BACKEND_URL: "https://api.example.com/" });

    expect(createAuthClient).toHaveBeenCalledTimes(1);
    const opts = createAuthClient.mock.calls[0][0];
    expect(opts.baseURL).toBe(window.location.origin);
    expect(opts.plugins).toEqual([{ id: "admin" }, { id: "fields" }]);
    expect(auth.signIn).toBe(signIn);
  });
});
