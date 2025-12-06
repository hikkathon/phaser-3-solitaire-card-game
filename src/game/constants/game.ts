// Game dimensions
export const GAME_WIDTH = 1024;
export const GAME_HEIGHT = 768;

// Card dimensions
export const CARD_WIDTH = 37;
export const CARD_HEIGHT = 52;

// Card values
export const MIN_CARD_VALUE = 1;
export const MAX_CARD_VALUE = 13;
export const KING_VALUE = 13;
export const ACE_VALUE = 1;

export type CardValue = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13;

// Card suits
export const CARD_SUIT = {
  HEART: 'HEART',
  DIAMOND: 'DIAMOND',
  SPADE: 'SPADE',
  CLUB: 'CLUB',
} as const;

export type CardSuit = (typeof CARD_SUIT)[keyof typeof CARD_SUIT];

// Card colors
export const CARD_SUIT_COLOR = {
  RED: 'RED',
  BLACK: 'BLACK',
} as const;

export type CardSuitColor = (typeof CARD_SUIT_COLOR)[keyof typeof CARD_SUIT_COLOR];

// Suit to color mapping
export const CARD_SUIT_TO_COLOR: Record<CardSuit, CardSuitColor> = {
  [CARD_SUIT.CLUB]: CARD_SUIT_COLOR.BLACK,
  [CARD_SUIT.SPADE]: CARD_SUIT_COLOR.BLACK,
  [CARD_SUIT.DIAMOND]: CARD_SUIT_COLOR.RED,
  [CARD_SUIT.HEART]: CARD_SUIT_COLOR.RED,
} as const;

// Card face state
export const CARD_FACE = {
  UP: 'UP',
  DOWN: 'DOWN',
} as const;

export type CardFace = (typeof CARD_FACE)[keyof typeof CARD_FACE];

// Game rules constants
export const TABLEAU_PILE_COUNT = 7;
export const FOUNDATION_PILE_COUNT = 4;
export const MAX_VISIBLE_DRAW_CARDS = 3;

// Validation constants
export const VALID_TABLEAU_CARD_DIFFERENCE = 1;
export const VALID_FOUNDATION_CARD_DIFFERENCE = 1;

// Helper functions for type safety
export const isValidCardValue = (value: number): value is CardValue => {
  return value >= MIN_CARD_VALUE && value <= MAX_CARD_VALUE && Number.isInteger(value);
};

export const getCardColor = (suit: CardSuit): CardSuitColor => {
  return CARD_SUIT_TO_COLOR[suit];
};

export const isRedSuit = (suit: CardSuit): boolean => {
  return CARD_SUIT_TO_COLOR[suit] === CARD_SUIT_COLOR.RED;
};

export const isBlackSuit = (suit: CardSuit): boolean => {
  return CARD_SUIT_TO_COLOR[suit] === CARD_SUIT_COLOR.BLACK;
};

// Constants
export const DEBUG = false;
export const SCALE = 1.5;
export const CARD_BACK_FRAME = 52;

// Positioning constants
export const FOUNDATION_PILE_X_POSITIONS = [360, 425, 490, 555];
export const FOUNDATION_PILE_Y_POSITION = 5;
export const DISCARD_PILE_X_POSITION = 85;
export const DISCARD_PILE_Y_POSITION = 5;
export const DRAW_PILE_X_POSITION = 5;
export const DRAW_PILE_Y_POSITION = 5;
export const TABLEAU_PILE_X_POSITION = 40;
export const TABLEAU_PILE_Y_POSITION = 92;

// Game constants
export const DRAW_PILE_MAX_VISIBLE_CARDS = 3;
export const CARD_STACK_OFFSET = 20;
export const ZONE_PADDING = 12;
export const BOX_OUTLINE_WIDTH = 2;
export const BOX_STROKE_ALPHA = 0.5;
export const DRAGGED_CARD_ALPHA = 0.8;

// Spacing constants
export const TABLEAU_PILE_SPACING = 85;
export const FOUNDATION_PILE_SPACING = 65;
export const DRAW_PILE_CARD_OFFSET = 5;

// Zone dimensions
export const CARD_ZONE_WIDTH = CARD_WIDTH * SCALE + 20;
export const CARD_ZONE_HEIGHT = CARD_HEIGHT * SCALE + ZONE_PADDING;
export const FOUNDATION_ZONE_WIDTH = 270;
export const FOUNDATION_ZONE_HEIGHT = 85;
export const TABLEAU_ZONE_WIDTH = 75.5;
export const TABLEAU_ZONE_HEIGHT = 585;
export const TABLEAU_ZONE_START_X = 30;
export const TABLEAU_ZONE_START_Y = 92;

// Card box dimensions
export const CARD_BOX_WIDTH = 56;
export const CARD_BOX_HEIGHT = 78;

// Suit frames
export const SUIT_FRAMES = {
  HEART: 26,
  DIAMOND: 13,
  SPADE: 39,
  CLUB: 0,
};

// Zone types
export const ZONE_TYPE = {
  FOUNDATION: 'FOUNDATION',
  TABLEAU: 'TABLEAU',
} as const;
export type ZoneType = keyof typeof ZONE_TYPE;

// Card indices
export const DISCARD_TOP_CARD_INDEX = 1;
export const DISCARD_BOTTOM_CARD_INDEX = 0;
