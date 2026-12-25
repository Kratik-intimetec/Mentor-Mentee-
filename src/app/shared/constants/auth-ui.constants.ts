export const AuthUiConstants = {
  contactNumberPlaceholder: 'Contact Number',
  contactNumberRequired: 'Contact number is required.',
  contactNumberInvalid: 'Enter a valid 10-digit contact number.',
  contactNumberDigitCount: 10,
  contactNumberPattern: /^\d{10}$/
} as const;
