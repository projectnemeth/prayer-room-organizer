import { inviteVolunteerFromInterest, requestInvitationMagicLink } from './auth'

describe('requestInvitationMagicLink', () => {
  it('normalizes email and gives a rate-limit diagnostic without revealing account state', async () => {
    const signInWithOtp = vi.fn().mockResolvedValue({ error: new Error('Email rate limit exceeded') })
    const client = { auth: { signInWithOtp } }

    await expect(requestInvitationMagicLink(client as never, ' Volunteer@Example.org ', 'https://altar.example.org/portal'))
      .rejects
      .toMatchObject({
        code: 'email-rate-limited',
        userMessage: expect.stringContaining('temporarily limited'),
      })
    expect(signInWithOtp).toHaveBeenCalledWith({
      email: 'volunteer@example.org',
      options: { emailRedirectTo: 'https://altar.example.org/portal', shouldCreateUser: false },
    })
  })
})

describe('inviteVolunteerFromInterest', () => {
  it('explains that a coordinator or administrator account needs an administrator to restore it', async () => {
    const context = new Response(JSON.stringify({ code: 'privileged-account-needs-admin' }), { status: 403 })
    const invoke = vi.fn().mockResolvedValue({ data: null, error: Object.assign(new Error('Edge Function returned a non-2xx status code'), { context }) })
    const client = { functions: { invoke } }

    await expect(inviteVolunteerFromInterest(client as never, '6f1c2b3a-1d2e-4f5a-8b6c-7d8e9f0a1b2c'))
      .rejects
      .toMatchObject({
        code: 'privileged-account-needs-admin',
        userMessage: 'This email belongs to a coordinator or administrator account. An administrator must restore it from account settings.',
      })
  })
})
