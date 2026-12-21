import { getCachedEntry, setCachedEntry } from '../src/db/apiCacheRepository';
import { fetchProductByBarcode } from '../src/services/openFoodFactsService';

jest.mock('../src/db/apiCacheRepository', () => ({
  getCachedEntry: jest.fn(),
  setCachedEntry: jest.fn(),
}));

const mockedGetCache = getCachedEntry as jest.MockedFunction<typeof getCachedEntry>;
const mockedSetCache = setCachedEntry as jest.MockedFunction<typeof setCachedEntry>;

describe('openFoodFactsService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    globalThis.fetch = jest.fn();
  });

  test('zavrne neveljavno črtno kodo brez klica API-ja', async () => {
    await expect(fetchProductByBarcode('abc')).rejects.toThrow('Črtna koda');
    expect(globalThis.fetch).not.toHaveBeenCalled();
  });

  test('vrne veljavne podatke iz SQLite predpomnilnika brez omrežnega klica', async () => {
    mockedGetCache.mockResolvedValueOnce({
      podatki: {
        barcode: '3017620422003',
        ime: 'Nutella',
        znamka: 'Ferrero',
        kcalNa100g: 539,
        beljakovineNa100g: 6.3,
        ogljikoviHidratiNa100g: 57.5,
        mascobeNa100g: 30.9,
      },
      zastarelo: false,
      potekOb: '2026-12-22T12:00:00.000Z',
    });

    const res = await fetchProductByBarcode('3017620422003');
    expect(res.izPredpomnilnika).toBe(true);
    expect(res.podatki.ime).toBe('Nutella');
    expect(globalThis.fetch).not.toHaveBeenCalled();
  });

  test('ob napaki omrežja vrne zastarele predpomnjene podatke kot rezervo', async () => {
    mockedGetCache.mockResolvedValueOnce({
      podatki: {
        barcode: '3017620422003',
        ime: 'Shranjeno živilo',
        znamka: null,
        kcalNa100g: 200,
        beljakovineNa100g: 5,
        ogljikoviHidratiNa100g: 20,
        mascobeNa100g: 10,
      },
      zastarelo: true,
      potekOb: '2026-12-20T12:00:00.000Z',
    });
    (globalThis.fetch as jest.Mock).mockRejectedValueOnce(new Error('Offline'));

    const res = await fetchProductByBarcode('3017620422003');
    expect(res.izPredpomnilnika).toBe(true);
    expect(res.zastarelo).toBe(true);
    expect(res.opozorilo).toBeDefined();
  });

  test('ob uspešnem klicu API shrani rezultat v predpomnilnik', async () => {
    mockedGetCache.mockResolvedValueOnce(null);
    (globalThis.fetch as jest.Mock).mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        status: 1,
        product: {
          product_name: 'Ovseni kosmiči',
          brands: 'Bio',
          nutriments: {
            'energy-kcal_100g': 370,
            proteins_100g: 13,
            carbohydrates_100g: 60,
            fat_100g: 7,
          },
        },
      }),
    });

    const res = await fetchProductByBarcode('1234567890123');
    expect(res.izPredpomnilnika).toBe(false);
    expect(res.podatki.ime).toBe('Ovseni kosmiči');
    expect(mockedSetCache).toHaveBeenCalledTimes(1);
  });
});
