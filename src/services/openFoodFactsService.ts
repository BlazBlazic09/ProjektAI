import { getCachedEntry, setCachedEntry } from '../db/apiCacheRepository';
import { ApiRezultat, PrehranskiIzdelek } from '../types/models';
import { isValidBarcode } from '../utils/validation';

const OFF_BASE_URL = 'https://world.openfoodfacts.org/api/v2/product';
const CACHE_TTL_MINUTES = 60 * 24; // 24 ur

interface OffApiResponse {
  status: number;
  product?: {
    product_name?: string;
    brands?: string;
    nutriments?: {
      'energy-kcal_100g'?: number;
      proteins_100g?: number;
      carbohydrates_100g?: number;
      fat_100g?: number;
    };
  };
}

function toNumberOrNull(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

/**
 * Pridobi prehranske podatke živila po črtni kodi iz Open Food Facts API
 * s predpomnjenjem v lokalno SQLite bazo in rezervnim prikazom brez povezave.
 */
export async function fetchProductByBarcode(
  barcode: string,
  options?: { forceRefresh?: boolean }
): Promise<ApiRezultat<PrehranskiIzdelek>> {
  const cleanCode = barcode.trim();
  if (!isValidBarcode(cleanCode)) {
    throw new Error('Črtna koda mora vsebovati od 8 do 14 števk.');
  }

  const cacheKey = `off:${cleanCode}`;
  const cached = await getCachedEntry<PrehranskiIzdelek>(cacheKey);

  if (cached && !cached.zastarelo && !options?.forceRefresh) {
    return {
      podatki: cached.podatki,
      izPredpomnilnika: true,
      zastarelo: false,
    };
  }

  try {
    const response = await fetch(`${OFF_BASE_URL}/${encodeURIComponent(cleanCode)}.json`, {
      headers: {
        'User-Agent': 'LifeOS/1.0 (student-project)',
      },
    });

    if (!response.ok) {
      throw new Error(`Strežnik Open Food Facts je vrnil napako (${response.status}).`);
    }

    const json = (await response.json()) as OffApiResponse;
    if (json.status !== 1 || !json.product) {
      throw new Error('Živilo s to črtno kodo ni bilo najdeno.');
    }

    const nutriments = json.product.nutriments ?? {};
    const product: PrehranskiIzdelek = {
      barcode: cleanCode,
      ime: json.product.product_name?.trim() || 'Neznano živilo',
      znamka: json.product.brands?.trim() || null,
      kcalNa100g: toNumberOrNull(nutriments['energy-kcal_100g']),
      beljakovineNa100g: toNumberOrNull(nutriments.proteins_100g),
      ogljikoviHidratiNa100g: toNumberOrNull(nutriments.carbohydrates_100g),
      mascobeNa100g: toNumberOrNull(nutriments.fat_100g),
    };

    await setCachedEntry(cacheKey, product, CACHE_TTL_MINUTES);

    return {
      podatki: product,
      izPredpomnilnika: false,
      zastarelo: false,
    };
  } catch (err) {
    if (cached) {
      return {
        podatki: cached.podatki,
        izPredpomnilnika: true,
        zastarelo: true,
        opozorilo: 'Ni povezave s strežnikom – prikazani so shranjeni podatki.',
      };
    }
    throw new Error(
      err instanceof Error ? err.message : 'Napaka pri pridobivanju podatkov o živilu.'
    );
  }
}
