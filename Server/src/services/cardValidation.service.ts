export interface CardValidationResult {
  valid: boolean;
  message?: string;
  network?: string;
  bank?: string;
  cardType?: string;
}

const luhnIsValid = (digits: string): boolean => {
  let sum = 0;
  let doubleDigit = false;
  for (let index = digits.length - 1; index >= 0; index -= 1) {
    let digit = Number(digits[index]);
    if (doubleDigit) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }
    sum += digit;
    doubleDigit = !doubleDigit;
  }
  return sum % 10 === 0;
};

export const validateCardNumber = async (input: unknown): Promise<CardValidationResult> => {
  const cardNumber = String(input ?? '').trim();
  if (!/^[0-9][0-9 -]*[0-9]$/.test(cardNumber)) {
    return { valid: false, message: 'Enter a card number using digits only (spaces or hyphens are allowed).' };
  }
  const digits = cardNumber.replace(/[ -]/g, '');
  if (digits.length < 12 || digits.length > 19) {
    return { valid: false, message: 'Card number must contain 12 to 19 digits.' };
  }
  if (!luhnIsValid(digits)) {
    return { valid: false, message: 'Card number checksum is invalid. Check the number and try again.' };
  }

  const apiKey = process.env.BINCODES_API_KEY?.trim();
  if (!apiKey) throw new Error('Card lookup is not configured.');

  try {
    const endpoint = new URL('https://api.bincodes.com/bin/');
    endpoint.searchParams.set('format', 'json');
    endpoint.searchParams.set('api_key', apiKey);
    endpoint.searchParams.set('bin', digits.slice(0, 6));
    const response = await fetch(endpoint, { signal: AbortSignal.timeout(7000) });
    if (!response.ok) throw new Error('Provider request failed');
    const result = await response.json() as {
      valid?: boolean | string;
      bank?: string;
      card?: string;
      type?: string;
      error?: string;
    };
    if (result.error || String(result.valid).toLowerCase() !== 'true') {
      return { valid: false, message: 'Card number could not be verified. Check the number or use another card.' };
    }
    const network = String(result.card || '').trim();
    const bank = String(result.bank || '').trim();
    const cardType = String(result.type || '').trim();
    if (!network || !bank || !cardType) {
      throw new Error('Provider returned incomplete card details');
    }
    return { valid: true, network, bank, cardType };
  } catch {
    throw new Error('Card verification is temporarily unavailable. Please try again.');
  }
};
