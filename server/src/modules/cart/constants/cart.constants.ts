/** HttpOnly guest cart session cookie. Value is a signed opaque session id. */
export const CART_SESSION_COOKIE = 'nsh_cart_session';

/** Guest cart and session cookie lifetime (30 days). */
export const GUEST_CART_TTL_MS = 30 * 24 * 60 * 60 * 1000;

export const MAX_CART_ITEM_QUANTITY = 99;

export const MAX_CART_NOTE_LENGTH = 500;

/** Upper bound for serialized customization JSON payloads. */
export const MAX_CUSTOMIZATION_JSON_BYTES = 8_192;

export const MAX_EMBROIDERY_TEXT_LENGTH = 120;

export const MAX_FABRIC_CHOICE_LENGTH = 120;

export const MAX_STYLE_NOTES_LENGTH = 500;

export const MAX_REFERENCE_IMAGE_URLS = 5;

export const MAX_REFERENCE_IMAGE_URL_LENGTH = 500;
