// Client-safe mirror of the authoritative server-side Pi Testnet Product Catalog
// Backend enforcement lives in api/pi/_catalog.ts (server never trusts frontend amounts).

export const GIG_ESCROW_RATE = 0.08; // +8% escrow

export function applyGigEscrow(basePi: number): number {
  const safeBase = Number(basePi);
  if (!Number.isFinite(safeBase) || safeBase <= 0) return 1.08;
  return Number((safeBase * (1 + GIG_ESCROW_RATE)).toFixed(7));
}

export const PI_PRODUCT_CATALOG: Record<string, number> = {
  // Rule 5 canonical catalog products
  test: 1.0,
  'pi-test': 1.0,
  'footer-pi-test': 1.0,
  'pi-testnet-test': 0.01,
  'goye-digital-product': 2,
  product: 2,
  certificate: 0.3,
  boost: 0.2,
  circle: 0.5,
  care: 0.5,
  card: 0.2,
  gig: applyGigEscrow(1.0), // 1.08 Pi (base 1.0 + 8% escrow)
  'gig-basic': applyGigEscrow(1.0), // 1.08 Pi
  'gig-standard': applyGigEscrow(2.0), // 2.16 Pi
  'gig-pro': applyGigEscrow(5.0), // 5.4 Pi
  'gig-enterprise': applyGigEscrow(10.0), // 10.8 Pi

  // Academy & Passes
  'ai-starter-tripwire': 1,
  'ai-starter-tripwire-pass': 1,
  academy_bundle: 2,
  'sirwise-academy-full': 2,
  'academy-mod-1': 1,
  'academy-mod-2': 1,
  'academy-mod-4': 1,

  // Store Products & eSIMs (src/data.ts)
  'digital-documentation-archiving': 0.5,
  'dubai-esim-1gb': 0.5,
  'dubai-esim-unlimited': 1.5,
  'esim-global': 0.5,
  'esim-global-5gb': 1,
  'esim-usa-5gb': 1,
  'esim-uk-5gb': 1,
  'esim-canada-5gb': 1,
  'esim-europe-10gb': 1.5,
  'esim-asia-5gb': 1,
  'esim-france-10gb': 1,
  'esim-germany-10gb': 1,
  'esim-japan-1gb': 0.5,
  'esim-turkey-1gb': 0.5,
  'esim-saudi-3gb': 1,
  'esim-south-africa-5gb': 1,
  'web3-starter-toolkit': 1,
  '1000-prompts': 1,
  'gpt-master-pack': 1,
  '5min-ai-prompt-blueprint': 1,
  'canva-church-flyers': 1,
  'canva-luxury-logos': 1,
  'digital-nomad-kit': 1.5,
  'canada-lmia': 2,
  'uk-care-pathway': 3,
  'japa-relocation-package': 3,
  'uk-cv-pack-pro': 1.5,
  'usa-canada-sop-samples': 1.5,
  'pi-network': 1.5,

  // Certified Specializations (src/data/specializations.ts)
  'uiux-web-dev-training': 1,
  'digital-recharge-voucher-systems': 0.5,
  'sirwise-certification-programs': 2,
  'defi-yield-farming': 1,
  'risk-management-cold-storage': 1,
  'digital-branding-epassport': 0.5,
  'smart-contract-development': 1,
  'crypto-digital-marketing': 1,
  'web3-blockchain-training': 1,
  'ai-training-solutions': 1,
  'graphic-design-creativity': 0.5,
  'digital-id-card-design': 0.5,

  // GOYE B2B Digital Services (src/data/goyeServices.ts)
  websites: 2,
  'web-apps': 2,
  'ai-assistants': 2,
  automation: 2,
  whatsapp: 2,
  'digital-marketing': 2,
  seo: 2,
  branding: 2,
};

export function getServerCatalogPrice(productId?: string | null): number | null {
  if (!productId || typeof productId !== 'string') return null;
  const key = productId.trim();
  if (Object.prototype.hasOwnProperty.call(PI_PRODUCT_CATALOG, key)) {
    return PI_PRODUCT_CATALOG[key];
  }
  if (key.startsWith('gig:')) {
    const baseId = key.slice(4);
    if (Object.prototype.hasOwnProperty.call(PI_PRODUCT_CATALOG, baseId)) {
      return applyGigEscrow(PI_PRODUCT_CATALOG[baseId]);
    }
  }
  return null;
}

export function validateServerPaymentAmount(
  productId: string | undefined | null,
  piAmount: unknown
): { valid: boolean; expected: number | null; actual: number | null; error: string | null } {
  const expected = getServerCatalogPrice(productId);
  if (expected === null) {
    return {
      valid: false,
      expected: null,
      actual: Number.isFinite(Number(piAmount)) ? Number(piAmount) : null,
      error: `Unknown product "${productId || ''}" in server catalog`,
    };
  }

  const actual = Number(piAmount);
  if (!Number.isFinite(actual) || actual <= 0) {
    return {
      valid: false,
      expected,
      actual: null,
      error: 'Invalid payment amount returned from Pi API',
    };
  }

  if (Math.abs(actual - expected) > 0.00001) {
    return {
      valid: false,
      expected,
      actual,
      error: `Amount mismatch for ${productId}: expected ${expected} Pi, got ${actual} Pi`,
    };
  }

  return { valid: true, expected, actual, error: null };
}
