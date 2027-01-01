import { sql } from 'drizzle-orm';
import {
  boolean,
  check,
  doublePrecision,
  index,
  integer,
  pgEnum,
  pgTable,
  real,
  text,
  timestamp,
  uniqueIndex,
  primaryKey,
  uuid,
} from 'drizzle-orm/pg-core';

const ts = (name: string) => timestamp(name, { withTimezone: true, mode: 'date' });

export const roleEnum = pgEnum('role', ['customer', 'organizer', 'admin']);
export const organizerStatusEnum = pgEnum('organizer_status', ['pending', 'approved', 'rejected']);
export const eventStatusEnum = pgEnum('event_status', ['draft', 'published', 'cancelled', 'completed']);
export const categoryEnum = pgEnum('event_category', ['music', 'tech', 'food', 'art', 'sports', 'business', 'culture', 'nightlife']);
export const currencyEnum = pgEnum('currency', ['ETB', 'USD']);
export const bookingStatusEnum = pgEnum('booking_status', ['held', 'confirmed', 'cancelled', 'expired']);
export const providerEnum = pgEnum('payment_provider', ['stripe', 'free']);
export const refundStatusEnum = pgEnum('refund_status', ['none', 'pending', 'refunded', 'manual']);
export const tokenPurposeEnum = pgEnum('token_purpose', ['verify', 'reset', 'email_change']);
export const notificationKindEnum = pgEnum('notification_kind', ['booking', 'refund', 'event', 'message', 'reminder', 'account']);
export const subscriberStatusEnum = pgEnum('subscriber_status', ['pending', 'confirmed', 'unsubscribed']);
export const mediaTypeEnum = pgEnum('media_type', ['image']);

export const users = pgTable(
  'users',
  {
    id: uuid().primaryKey().defaultRandom(),
    name: text().notNull(),
    /** Always stored lower-case */
    email: text().notNull(),
    /** Null for accounts that only sign in with Google */
    passwordHash: text('password_hash'),
    /** Google account id ("sub" claim), set once the user signs in with Google */
    googleSub: text('google_sub'),
    role: roleEnum().notNull().default('customer'),
    avatarUrl: text('avatar_url'),
    emailVerifiedAt: ts('email_verified_at'),
    /** Set by an admin. A suspended account can't sign in and its sessions stop working. */
    suspendedAt: ts('suspended_at'),
    createdAt: ts('created_at').notNull().defaultNow(),
  },
  (t) => [uniqueIndex('users_email_key').on(t.email), uniqueIndex('users_google_sub_key').on(t.googleSub)],
);

/** Server-side sessions. The cookie holds a random token; only its SHA-256 is stored. */
export const sessions = pgTable(
  'sessions',
  {
    tokenHash: text('token_hash').primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    expiresAt: ts('expires_at').notNull(),
    createdAt: ts('created_at').notNull().defaultNow(),
  },
  (t) => [index('sessions_user_idx').on(t.userId)],
);

/** Single-use links sent by email: verify the address, reset the password, or confirm a new address. */
export const emailTokens = pgTable('email_tokens', {
  tokenHash: text('token_hash').primaryKey(),
  userId: uuid('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  purpose: tokenPurposeEnum().notNull().default('verify'),
  /** The address to switch to, for purpose = email_change */
  newEmail: text('new_email'),
  expiresAt: ts('expires_at').notNull(),
  usedAt: ts('used_at'),
  createdAt: ts('created_at').notNull().defaultNow(),
});

export const organizers = pgTable(
  'organizers',
  {
    id: text().primaryKey(),
    /** The account that manages this organizer. Seeded organizers may have none. */
    ownerId: uuid('owner_id').references(() => users.id, { onDelete: 'set null' }),
    name: text().notNull(),
    handle: text().notNull(),
    status: organizerStatusEnum().notNull().default('pending'),
    /** Null = no picture (the site shows the first letter) */
    avatarUrl: text('avatar_url'),
    coverUrl: text('cover_url').notNull(),
    bio: text().notNull().default(''),
    city: text().notNull(),
    followers: integer().notNull().default(0),
    verified: boolean().notNull().default(false),
    createdAt: ts('created_at').notNull().defaultNow(),
  },
  (t) => [uniqueIndex('organizers_handle_key').on(t.handle), uniqueIndex('organizers_owner_key').on(t.ownerId)],
);

export const events = pgTable(
  'events',
  {
    id: text().primaryKey(),
    organizerId: text('organizer_id')
      .notNull()
      .references(() => organizers.id, { onDelete: 'cascade' }),
    title: text().notNull(),
    description: text().notNull(),
    category: categoryEnum().notNull(),
    startsAt: ts('starts_at').notNull(),
    endsAt: ts('ends_at').notNull(),
    venue: text().notNull(),
    city: text().notNull(),
    address: text().notNull().default(''),
    lat: doublePrecision().notNull(),
    lng: doublePrecision().notNull(),
    minAge: integer('min_age').notNull().default(0),
    requirements: text().array().notNull().default(sql`'{}'::text[]`),
    /** Whole currency units. 0 means free. */
    price: integer().notNull(),
    currency: currencyEnum().notNull().default('ETB'),
    capacity: integer().notNull(),
    seatsLeft: integer('seats_left').notNull(),
    status: eventStatusEnum().notNull().default('draft'),
    coverUrl: text('cover_url').notNull(),
    aspect: real().notNull().default(1.3),
    tags: text().array().notNull().default(sql`'{}'::text[]`),
    createdAt: ts('created_at').notNull().defaultNow(),
  },
  (t) => [
    index('events_organizer_idx').on(t.organizerId),
    index('events_status_starts_idx').on(t.status, t.startsAt),
    check('events_seats_check', sql`${t.seatsLeft} >= 0 AND ${t.seatsLeft} <= ${t.capacity}`),
    check('events_price_check', sql`${t.price} >= 0`),
  ],
);

export const eventMedia = pgTable(
  'event_media',
  {
    id: text().primaryKey(),
    eventId: text('event_id')
      .notNull()
      .references(() => events.id, { onDelete: 'cascade' }),
    type: mediaTypeEnum().notNull(),
    url: text().notNull(),
    position: integer().notNull().default(0),
  },
  (t) => [index('event_media_event_idx').on(t.eventId)],
);

export const reviews = pgTable(
  'reviews',
  {
    id: text().primaryKey(),
    eventId: text('event_id')
      .notNull()
      .references(() => events.id, { onDelete: 'cascade' }),
    /** Null for seeded reviews */
    userId: uuid('user_id').references(() => users.id, { onDelete: 'set null' }),
    userName: text('user_name').notNull(),
    avatarUrl: text('avatar_url'),
    rating: integer().notNull(),
    comment: text().notNull(),
    createdAt: ts('created_at').notNull().defaultNow(),
  },
  (t) => [
    index('reviews_event_idx').on(t.eventId),
    uniqueIndex('reviews_event_user_key').on(t.eventId, t.userId),
    check('reviews_rating_check', sql`${t.rating} BETWEEN 1 AND 5`),
  ],
);

export const bookings = pgTable(
  'bookings',
  {
    id: uuid().primaryKey().defaultRandom(),
    eventId: text('event_id')
      .notNull()
      .references(() => events.id),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id),
    quantity: integer().notNull(),
    status: bookingStatusEnum().notNull().default('held'),
    holdExpiresAt: ts('hold_expires_at').notNull(),
    provider: providerEnum().notNull(),
    /** Total in whole currency units, fixed when the hold is created */
    amount: integer().notNull(),
    currency: currencyEnum().notNull(),
    /** Stripe Checkout Session id (or test_... for the development checkout) */
    paymentRef: text('payment_ref'),
    /** Stripe PaymentIntent id, used for refunds */
    paymentIntent: text('payment_intent'),
    refundStatus: refundStatusEnum('refund_status').notNull().default('none'),
    createdAt: ts('created_at').notNull().defaultNow(),
    confirmedAt: ts('confirmed_at'),
    cancelledAt: ts('cancelled_at'),
    /** Set when the 24-hour reminder went out, so it is sent once */
    reminderSentAt: ts('reminder_sent_at'),
  },
  (t) => [
    index('bookings_user_idx').on(t.userId, t.createdAt),
    index('bookings_event_idx').on(t.eventId, t.status),
    index('bookings_hold_idx').on(t.holdExpiresAt).where(sql`${t.status} = 'held'`),
    uniqueIndex('bookings_payment_ref_key').on(t.paymentRef),
    check('bookings_quantity_check', sql`${t.quantity} BETWEEN 1 AND 10`),
  ],
);

export const tickets = pgTable('tickets', {
  id: uuid().primaryKey().defaultRandom(),
  bookingId: uuid('booking_id')
    .notNull()
    .unique()
    .references(() => bookings.id, { onDelete: 'cascade' }),
  qrToken: text('qr_token').notNull().unique(),
  checkedInAt: ts('checked_in_at'),
  checkedInBy: uuid('checked_in_by').references(() => users.id),
});

/** Webhook events already handled, so a retried delivery is not processed twice. */
export const paymentEvents = pgTable('payment_events', {
  id: text().primaryKey(),
  provider: providerEnum().notNull(),
  receivedAt: ts('received_at').notNull().defaultNow(),
});

export const supportRequests = pgTable('support_requests', {
  id: text().primaryKey(),
  userId: uuid('user_id').references(() => users.id, { onDelete: 'set null' }),
  message: text().notNull(),
  /** Set when an admin marks the request as handled */
  resolvedAt: ts('resolved_at'),
  createdAt: ts('created_at').notNull().defaultNow(),
});

/** Who follows which organizer. organizers.followers is kept in step with it. */
export const follows = pgTable(
  'follows',
  {
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    organizerId: text('organizer_id')
      .notNull()
      .references(() => organizers.id, { onDelete: 'cascade' }),
    createdAt: ts('created_at').notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.organizerId] }), index('follows_organizer_idx').on(t.organizerId)],
);
/** Messages people send to an organizer from its public page. */
export const organizerMessages = pgTable(
  'organizer_messages',
  {
    id: uuid().primaryKey().defaultRandom(),
    organizerId: text('organizer_id')
      .notNull()
      .references(() => organizers.id, { onDelete: 'cascade' }),
    userId: uuid('user_id').references(() => users.id, { onDelete: 'set null' }),
    /** Copied at send time so the organizer can still reply if the account is deleted */
    senderName: text('sender_name').notNull(),
    senderEmail: text('sender_email').notNull(),
    body: text().notNull(),
    createdAt: ts('created_at').notNull().defaultNow(),
    readAt: ts('read_at'),
  },
  (t) => [index('organizer_messages_org_idx').on(t.organizerId, t.createdAt)],
);

/** In-app notifications shown under the navbar bell. */
export const notifications = pgTable(
  'notifications',
  {
    id: uuid().primaryKey().defaultRandom(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    kind: notificationKindEnum().notNull(),
    title: text().notNull(),
    body: text().notNull().default(''),
    /** A path on the site, e.g. /tickets */
    link: text(),
    createdAt: ts('created_at').notNull().defaultNow(),
    readAt: ts('read_at'),
  },
  (t) => [index('notifications_user_idx').on(t.userId, t.createdAt), index('notifications_unread_idx').on(t.userId).where(sql`${t.readAt} IS NULL`)],
);

/**
 * Newsletter sign-ups from the footer. Double opt-in: an address only counts once the link
 * sent to it was opened. Tokens are stored as SHA-256, like the other emailed links.
 */
export const newsletterSubscribers = pgTable('newsletter_subscribers', {
  /** Always stored lower-case */
  email: text().primaryKey(),
  status: subscriberStatusEnum().notNull().default('pending'),
  confirmTokenHash: text('confirm_token_hash').unique(),
  /** Permanent, so every newsletter can carry a one-click unsubscribe link */
  unsubscribeTokenHash: text('unsubscribe_token_hash').notNull().unique(),
  /** The interface language at sign-up, for the emails */
  lang: text().notNull().default('en'),
  confirmSentAt: ts('confirm_sent_at'),
  confirmedAt: ts('confirmed_at'),
  unsubscribedAt: ts('unsubscribed_at'),
  createdAt: ts('created_at').notNull().defaultNow(),
});
