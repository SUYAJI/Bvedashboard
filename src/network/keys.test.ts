import { describe, expect, it } from 'vitest';
import { keyringFor, verify } from './keys.ts';

describe('keys', () => {
  it('gives each agent of a world one identifier, the same every time', async () => {
    const [imani, again, hana] = await Promise.all([
      keyringFor(2018).did('p-imani'),
      keyringFor(2018).did('p-imani'),
      keyringFor(2018).did('p-hana'),
    ]);
    expect(imani).toMatch(/^did:key:z6Mk[1-9A-HJ-NP-Za-km-z]{44}$/);
    expect(again).toBe(imani);
    expect(hana).not.toBe(imani);
    expect(await keyringFor(7).did('p-imani')).not.toBe(imani);
  });

  it('signs so that anyone can check with the identifier alone', async () => {
    const keyring = keyringFor(2018);
    const did = await keyring.did('p-imani');
    const signature = await keyring.sign('p-imani', 'Saturday at 9:00');
    expect(await verify(did, 'Saturday at 9:00', signature)).toBe(true);
    expect(await keyring.sign('p-imani', 'Saturday at 9:00')).toBe(signature);
  });

  it('refuses a changed text, another signer and a malformed identifier', async () => {
    const keyring = keyringFor(2018);
    const signature = await keyring.sign('p-imani', 'Saturday at 9:00');
    expect(await verify(await keyring.did('p-imani'), 'Saturday at 10:00', signature)).toBe(false);
    expect(await verify(await keyring.did('p-hana'), 'Saturday at 9:00', signature)).toBe(false);
    expect(await verify('did:key:zNotAKey', 'Saturday at 9:00', signature)).toBe(false);
  });
});
