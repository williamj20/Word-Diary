import {
  afterEach,
  assert,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest';

import {
  getEmailConfirmationRequest,
  rememberEmailConfirmationRequest,
  rememberResendCooldown,
} from '@/lib/confirmation-request';

vi.mock('server-only', () => ({}));
vi.mock('next/headers', () => ({
  cookies: async () => ({
    get: (name: string) => store.get(name),
    set: (name: string, value: string) => store.set(name, { value }),
  }),
}));

const store = new Map<string, { value: string }>();
const email = 'river@example.com';

const createRequest = async () => {
  await rememberEmailConfirmationRequest(email);
  const request = await getEmailConfirmationRequest();
  assert.isNotNull(request);
  return request;
};

describe('email confirmation requests', () => {
  beforeEach(() => {
    vi.stubEnv('CONFIRMATION_COOKIE_SIGNING_KEY', 'ab'.repeat(32));
    vi.useFakeTimers();
  });

  afterEach(() => {
    store.clear();
    vi.useRealTimers();
    vi.unstubAllEnvs();
  });

  it('reads the signup email and initial resend cooldown', async () => {
    await rememberEmailConfirmationRequest(email, { startCooldown: true });
    expect(await getEmailConfirmationRequest()).toMatchObject({
      email,
      remainingSeconds: 60,
    });
  });

  it('expires the request after ten minutes', async () => {
    await rememberEmailConfirmationRequest(email);
    vi.advanceTimersByTime(599_999);
    expect((await getEmailConfirmationRequest())?.email).toBe(email);
    vi.advanceTimersByTime(1);
    expect(await getEmailConfirmationRequest()).toBeNull();
  });

  it('rejects a request signed with a different key', async () => {
    await createRequest();
    vi.stubEnv('CONFIRMATION_COOKIE_SIGNING_KEY', 'cd'.repeat(32));
    expect(await getEmailConfirmationRequest()).toBeNull();
  });

  it('rounds up the seconds left after a resend', async () => {
    const request = await createRequest();
    await rememberResendCooldown(request.id);
    vi.advanceTimersByTime(12_750);
    expect((await getEmailConfirmationRequest())?.remainingSeconds).toBe(48);
  });

  it('ignores a previous request’s cooldown', async () => {
    const previous = await createRequest();
    await rememberResendCooldown(previous.id);

    const current = await createRequest();
    expect(current.remainingSeconds).toBe(0);
  });
});
