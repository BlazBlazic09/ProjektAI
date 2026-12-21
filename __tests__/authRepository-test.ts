import { hashGeslo, loginUser, registerUser } from '../src/db/authRepository';
import { getDatabase } from '../src/db/database';

jest.mock('../src/db/database', () => ({
  getDatabase: jest.fn(),
}));

const mockedGetDatabase = getDatabase as jest.MockedFunction<typeof getDatabase>;

describe('authRepository', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('hashGeslo je determinističen in ne vrača čistega gesla', () => {
    const h1 = hashGeslo('skrivnost123');
    const h2 = hashGeslo('skrivnost123');
    expect(h1).toBe(h2);
    expect(h1).not.toContain('skrivnost123');
  });

  test('registerUser zavrne duplikat e-pošte', async () => {
    mockedGetDatabase.mockResolvedValueOnce({
      getFirstAsync: jest.fn().mockResolvedValueOnce({ id: 1 }),
      runAsync: jest.fn(),
    } as never);

    await expect(
      registerUser('Blaz', 'blaz@example.com', 'geslo123')
    ).rejects.toThrow('že obstaja');
  });

  test('loginUser uspe ob pravilnem geslu in ne vrača geslo_hash', async () => {
    mockedGetDatabase.mockResolvedValueOnce({
      getFirstAsync: jest.fn().mockResolvedValueOnce({
        id: 2,
        ime: 'Blaz',
        email: 'blaz@example.com',
        geslo_hash: hashGeslo('tajno123'),
        ustvarjeno: '2026-12-21',
      }),
    } as never);

    const user = await loginUser('blaz@example.com', 'tajno123');
    expect(user.email).toBe('blaz@example.com');
    expect('geslo_hash' in user).toBe(false);
  });
});
