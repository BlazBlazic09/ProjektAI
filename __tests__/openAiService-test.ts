import { getCachedEntry, setCachedEntry } from '../src/db/apiCacheRepository';
import { askLifeOsAssistant } from '../src/services/openAiService';

jest.mock('../src/db/apiCacheRepository', () => ({
  getCachedEntry: jest.fn(),
  setCachedEntry: jest.fn(),
}));

const mockedGetCache = getCachedEntry as jest.MockedFunction<typeof getCachedEntry>;
const mockedSetCache = setCachedEntry as jest.MockedFunction<typeof setCachedEntry>;

describe('openAiService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    globalThis.fetch = jest.fn();
  });

  test('javi jasno napako, če API ključ ni nastavljen in ni predpomnilnika', async () => {
    mockedGetCache.mockResolvedValueOnce(null);
    await expect(
      askLifeOsAssistant('Načrtuj moj dan', [], { apiKey: '' })
    ).rejects.toThrow('EXPO_PUBLIC_OPENAI_API_KEY');
  });

  test('vrne odgovor iz /v1/responses in ga shrani v predpomnilnik', async () => {
    mockedGetCache.mockResolvedValueOnce(null);
    (globalThis.fetch as jest.Mock).mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        output_text: 'Začni z najpomembnejšim opravilom zjutraj.',
      }),
    });

    const res = await askLifeOsAssistant('Načrtuj moj dan', [], {
      apiKey: 'test-key',
    });
    expect(res.izPredpomnilnika).toBe(false);
    expect(res.podatki).toContain('najpomembnejšim');
    expect(mockedSetCache).toHaveBeenCalledTimes(1);
  });
});
