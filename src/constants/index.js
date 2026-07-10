const ROLES = {
  NORMAL_USER: 'NORMAL_USER',
  AMBASSADOR: 'AMBASSADOR',
  ADMIN: 'ADMIN',
};

const INVITE_STATUS = {
  PENDING: 'PENDING',
  ACCEPTED: 'ACCEPTED',
  EXPIRED: 'EXPIRED',
  REVOKED: 'REVOKED',
};

const REFERRAL_STATUS = {
  PENDING: 'PENDING',
  COUNTED: 'COUNTED',
  REJECTED: 'REJECTED',
};

const ENTITY_STATUS = {
  ACTIVE: 'ACTIVE',
  INACTIVE: 'INACTIVE',
};

const COMPETITION_STATUS = {
  UPCOMING: 'UPCOMING',
  ACTIVE: 'ACTIVE',
  ENDED: 'ENDED',
  GRACE_PERIOD: 'GRACE_PERIOD',
  ARCHIVED: 'ARCHIVED',
};

const PRODUCT_STATUS = {
  DRAFT: 'DRAFT',
  ACTIVE: 'ACTIVE',
  OUT_OF_STOCK: 'OUT_OF_STOCK',
  ARCHIVED: 'ARCHIVED',
};

const ORDER_STATUS = {
  PENDING: 'PENDING',
  CONFIRMED: 'CONFIRMED',
  PROCESSING: 'PROCESSING',
  SHIPPED: 'SHIPPED',
  DELIVERED: 'DELIVERED',
  CANCELLED: 'CANCELLED',
  REFUNDED: 'REFUNDED',
};

const MAX_FEATURED_PRODUCTS = 5;

const PAYMENT_METHODS = {
  POINTS: 'points',
  STRIPE: 'stripe',
};

const POINT_ACTIONS = {
  INVITE: 'invite',
  PROMPT_RESPONSE: 'prompt_response',
  LIKE: 'like',
  COMMENT: 'comment',
};

const POINT_CATEGORIES = {
  INVITE: 'invite',
  PROMPT: 'prompt',
  LIKE: 'like',
  COMMENT: 'comment',
  WINNER_BONUS: 'winner_bonus',
  ADMIN_ADJUSTMENT: 'admin_adjustment',
};

const POINT_SOURCE_TYPES = {
  REFERRAL: 'referral',
};

const DEFAULT_POINT_RULES = [
  { action: POINT_ACTIONS.INVITE, points: 10 },
  { action: POINT_ACTIONS.PROMPT_RESPONSE, points: 5 },
  { action: POINT_ACTIONS.LIKE, points: 5 },
  { action: POINT_ACTIONS.COMMENT, points: 5 },
];

const AUTH = {
  COOKIE_NAME: 'bea_token',
  REFERRAL_CODE_LENGTH: 8,
  MAGIC_TOKEN_BYTES: 32,
};

const MESSAGES = {
  // auth
  MAGIC_LINK_SENT: 'If an account exists for this email, a login link has been sent.',
  MAGIC_LINK_INVALID: 'This login link is invalid or has already been used.',
  MAGIC_LINK_EXPIRED: 'This login link has expired. Please request a new one.',
  LOGIN_SUCCESS: 'Logged in successfully.',
  LOGOUT_SUCCESS: 'Logged out successfully.',
  INVALID_CREDENTIALS: 'Invalid email or password.',
  UNAUTHORIZED: 'Authentication required.',
  FORBIDDEN: 'You do not have permission to perform this action.',
  USER_NOT_FOUND: 'User not found.',

  // waitlist
  WAITLIST_JOINED: 'You have joined the waitlist. Check your email for your login link.',
  EMAIL_ALREADY_EXISTS: 'This email is already on the waitlist.',
  INVALID_REFERRAL_CODE: 'Invalid referral code.',

  // ambassador
  INVITE_SENT: 'Ambassador invite sent successfully.',
  INVITE_ALREADY_EXISTS: 'An active invite already exists for this email.',
  INVITE_INVALID: 'This invite link is invalid.',
  INVITE_EXPIRED: 'This invite link has expired. Please contact the Bea team.',
  INVITE_REVOKED: 'This invite has been revoked.',
  INVITE_ALREADY_ACCEPTED: 'This invite has already been used.',
  INVITE_NOT_FOUND: 'Invite not found.',
  INVITE_REVOKE_SUCCESS: 'Invite revoked successfully.',
  ONBOARDING_COMPLETE: 'Welcome to Bea! Your ambassador account is now active.',
  ALREADY_AMBASSADOR: 'This account is already an active ambassador.',

  // shared
  SCHOOL_NOT_FOUND: 'School not found.',
  MARKET_NOT_FOUND: 'Market not found.',
  COMPETITION_NOT_FOUND: 'Competition not found.',
  COMPETITION_DATE_CONFLICT: 'A competition already exists that overlaps with the given dates.',
  COMPETITION_END_BEFORE_START: 'End date must be after start date.',
  COMPETITION_CANNOT_DELETE_ACTIVE: 'Cannot delete an active or ongoing competition.',
  VALIDATION_FAILED: 'Validation failed.',
  NOT_FOUND: 'Resource not found.',
  INTERNAL_ERROR: 'Something went wrong. Please try again later.',
  TOO_MANY_REQUESTS: 'Too many requests. Please try again later.',

  // products
  PRODUCT_NOT_FOUND: 'Product not found.',
  CATEGORY_NOT_FOUND: 'Category not found.',
  PRODUCT_SLUG_EXISTS: 'A product with this slug already exists.',
  CATEGORY_SLUG_EXISTS: 'A category with this slug already exists.',
  MAX_FEATURED_REACHED: 'Maximum of 5 featured products allowed. Please unfeature another product first.',
  PRODUCT_OUT_OF_STOCK: 'Product is out of stock.',
  INSUFFICIENT_STOCK: 'Insufficient stock for this product.',
  MAX_PER_USER_REACHED: 'You have reached the purchase limit for this product.',

  // orders
  ORDER_NOT_FOUND: 'Order not found.',
  INSUFFICIENT_POINTS: 'You do not have enough points for this order.',
  ORDER_CANNOT_CANCEL: 'This order cannot be cancelled in its current status.',
  ORDER_INVALID_TRANSITION: 'Invalid order status transition.',
  ORDER_EMPTY_ITEMS: 'Order must contain at least one item.',

  // stripe / payments
  STRIPE_PAYMENT_FAILED: 'Payment processing failed. Please try again.',
  STRIPE_REFUND_FAILED: 'Refund processing failed. Please contact support.',
  STRIPE_WEBHOOK_INVALID: 'Invalid webhook signature.',
  ORDER_AWAITING_PAYMENT: 'Order created. Complete payment to confirm your order.',
  ORDER_STRIPE_REFUND_INITIATED: 'Stripe refund has been initiated.',
};

const EMAIL_SUBJECTS = {
  MAGIC_LINK: 'Your Bea login link',
  WAITLIST_WELCOME: 'Welcome to the Bea waitlist!',
  AMBASSADOR_INVITE: 'You are invited to become a Bea Ambassador',
};

export {
  ROLES,
  INVITE_STATUS,
  REFERRAL_STATUS,
  ENTITY_STATUS,
  COMPETITION_STATUS,
  PRODUCT_STATUS,
  ORDER_STATUS,
  MAX_FEATURED_PRODUCTS,
  PAYMENT_METHODS,
  POINT_ACTIONS,
  POINT_CATEGORIES,
  POINT_SOURCE_TYPES,
  DEFAULT_POINT_RULES,
  AUTH,
  MESSAGES,
  EMAIL_SUBJECTS,
};
