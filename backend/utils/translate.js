// backend/utils/translate.js
// Auto-translation helper using `@vitalets/google-translate-api`.
// This is a free, unofficial Google Translate API — no API key required.
//
// Usage in productController:
//   When admin provides English name/description, we auto-translate to Spanish
//   using this helper. The admin can always override the Spanish text manually.
//
// Note: This uses Google's public endpoint. For high-traffic production use,
// switch to the official Google Cloud Translation API with a paid key.

import { translate } from '@vitalets/google-translate-api'

/**
 * Translate text from one language to another.
 *
 * @param {string} text       - Text to translate
 * @param {string} targetLang - Target language code ('es', 'en', 'fr', etc.)
 * @param {string} sourceLang - Source language code (default: 'en')
 * @returns {Promise<string>}  - Translated text
 */
export async function translateText(text, targetLang, sourceLang = 'en') {
  if (!text?.trim()) return ''
  // Don't waste a request if source and target are the same
  if (sourceLang === targetLang) return text

  try {
    const result = await translate(text, { from: sourceLang, to: targetLang })
    return result.text || text
  } catch (err) {
    // Translation failure is non-fatal — return original text as fallback
    console.warn(`Translation failed (${sourceLang} → ${targetLang}):`, err.message)
    return text
  }
}

/**
 * Auto-translate product fields from English to Spanish.
 * Returns an object with translated name and description.
 * Falls back to the original English if translation fails.
 *
 * @param {{ name: string, description: string }} fields
 * @returns {Promise<{ nameEs: string, descriptionEs: string }>}
 */
export async function autoTranslateProduct({ name, description }) {
  const [nameEs, descriptionEs] = await Promise.all([
    translateText(name,        'es'),
    translateText(description, 'es'),
  ])
  return { nameEs, descriptionEs }
}