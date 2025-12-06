import { ACE_VALUE, CARD_SUIT, CardSuit, KING_VALUE, MAX_CARD_VALUE } from '../constants/game';
import { Card } from './card';
import { Deck } from './deck';
import { FoundationPile } from './foundation-pile';

export class Solitaire {
  #deck: Deck;
  #foundationPiles: Map<CardSuit, FoundationPile>;
  #tableauPiles: Card[][];

  // Game constants
  static readonly TABLEAU_PILE_COUNT = 7;
  static readonly MIN_TABLEAU_CARD_VALUE = KING_VALUE;
  static readonly MIN_FOUNDATION_CARD_VALUE = ACE_VALUE;
  static readonly TABLEAU_CARD_VALUES_DIFF = 1;

  constructor() {
    this.#deck = new Deck();
    this.#foundationPiles = this.#initializeFoundationPiles();
    this.#tableauPiles = this.#initializeTableauPiles();
  }

  get drawPile(): Card[] {
    return this.#deck.drawPile;
  }

  get discardPile(): Card[] {
    return this.#deck.discardPile;
  }

  get tableauPiles(): Card[][] {
    return this.#tableauPiles;
  }

  get foundationPiles(): FoundationPile[] {
    return Array.from(this.#foundationPiles.values());
  }

  get wonGame(): boolean {
    // Используем Array.from для преобразования Map в массив
    return Array.from(this.#foundationPiles.values()).every(pile => pile.value === MAX_CARD_VALUE);
  }

  /**
   * Resets the solitaire game state and setups up the game state for a new game by building the tableau piles.
   */
  public newGame(): void {
    this.#deck.reset();
    this.#resetFoundationPiles();
    this.#resetTableauPiles();
    this.#setupTableauPiles();
  }

  public drawCard(): boolean {
    const card = this.#deck.draw();
    if (!card) {
      return false;
    }

    card.flip();
    this.#deck.discardPile.push(card);
    return true;
  }

  public shuffleDiscardPile(): boolean {
    if (this.#deck.drawPile.length !== 0) {
      return false;
    }

    this.#deck.shuffleInDiscardPile();
    return true;
  }

  public playDiscardPileCardToFoundation(): boolean {
    const card = this.#getTopDiscardCard();
    if (!card || !this.#isValidMoveToFoundation(card)) {
      return false;
    }

    this.#addCardToFoundation(card);
    this.#removeTopDiscardCard();
    return true;
  }

  public playDiscardPileCardToTableau(targetTableauIndex: number): boolean {
    const card = this.#getTopDiscardCard();
    const targetTableauPile = this.#getTableauPile(targetTableauIndex);

    if (!card || !targetTableauPile || !this.#isValidTableauMove(card, targetTableauPile)) {
      return false;
    }

    targetTableauPile.push(card);
    this.#removeTopDiscardCard();
    return true;
  }

  public flipTopTableauCard(tableauIndex: number): boolean {
    const card = this.#getTopTableauCard(tableauIndex);

    if (!card || card.isFaceUp) {
      return false;
    }

    card.flip();
    return true;
  }

  public moveTableauCardsToAnotherTableau(
    sourceTableauIndex: number,
    cardIndex: number,
    targetTableauIndex: number
  ): boolean {
    const sourcePile = this.#getTableauPile(sourceTableauIndex);
    const targetPile = this.#getTableauPile(targetTableauIndex);
    const card = sourcePile?.[cardIndex];

    if (!card || !sourcePile || !targetPile || !card.isFaceUp) {
      return false;
    }

    if (!this.#isValidTableauMove(card, targetPile)) {
      return false;
    }

    this.#moveCardsBetweenTableaus(sourcePile, targetPile, cardIndex);
    return true;
  }

  public moveTableauCardToFoundation(tableauIndex: number): boolean {
    const card = this.#getTopTableauCard(tableauIndex);

    if (!card || !this.#isValidMoveToFoundation(card)) {
      return false;
    }

    this.#addCardToFoundation(card);
    this.#getTableauPile(tableauIndex)?.pop();
    return true;
  }

  // Private helper methods

  #initializeFoundationPiles(): Map<CardSuit, FoundationPile> {
    const map = new Map<CardSuit, FoundationPile>();

    // Необходимо использовать правильные значения из CARD_SUIT
    const suits: CardSuit[] = [
      CARD_SUIT.CLUB as CardSuit,
      CARD_SUIT.SPADE as CardSuit,
      CARD_SUIT.HEART as CardSuit,
      CARD_SUIT.DIAMOND as CardSuit,
    ];

    suits.forEach(suit => {
      map.set(suit, new FoundationPile(suit));
    });

    return map;
  }

  #initializeTableauPiles(): Card[][] {
    return Array.from({ length: Solitaire.TABLEAU_PILE_COUNT }, () => []);
  }

  #resetFoundationPiles(): void {
    this.#foundationPiles.forEach(pile => pile.reset());
  }

  #resetTableauPiles(): void {
    this.#tableauPiles = this.#initializeTableauPiles();
  }

  #setupTableauPiles(): void {
    for (let row = 0; row < Solitaire.TABLEAU_PILE_COUNT; row++) {
      for (let col = row; col < Solitaire.TABLEAU_PILE_COUNT; col++) {
        const card = this.#deck.draw();
        if (!card) break;

        // Flip the diagonal cards (row === col)
        if (col === row) {
          card.flip();
        }

        this.#tableauPiles[col].push(card);
      }
    }
  }

  #getFoundationPile(suit: CardSuit): FoundationPile {
    const pile = this.#foundationPiles.get(suit);
    if (!pile) {
      throw new Error(`Foundation pile for suit ${suit} not found`);
    }
    return pile;
  }

  #getTopDiscardCard(): Card | undefined {
    return this.#deck.discardPile[this.#deck.discardPile.length - 1];
  }

  #getTopTableauCard(tableauIndex: number): Card | undefined {
    const pile = this.#getTableauPile(tableauIndex);
    return pile?.[pile.length - 1];
  }

  #getTableauPile(index: number): Card[] | undefined {
    return this.#tableauPiles[index];
  }

  #isValidMoveToFoundation(card: Card): boolean {
    const foundationPile = this.#getFoundationPile(card.suit as CardSuit);
    return card.value === foundationPile.value + 1;
  }

  #isValidTableauMove(card: Card, tableauPile: Card[]): boolean {
    if (tableauPile.length === 0) {
      return card.value === Solitaire.MIN_TABLEAU_CARD_VALUE;
    }

    const lastCard = tableauPile[tableauPile.length - 1];

    if (lastCard.value === Solitaire.MIN_FOUNDATION_CARD_VALUE) {
      return false;
    }

    const isValidColor = lastCard.color !== card.color;
    const isValidValue = lastCard.value === card.value + Solitaire.TABLEAU_CARD_VALUES_DIFF;

    return isValidColor && isValidValue;
  }

  #addCardToFoundation(card: Card): void {
    const foundationPile = this.#getFoundationPile(card.suit as CardSuit);
    foundationPile.addCard();
  }

  #removeTopDiscardCard(): void {
    this.#deck.discardPile.pop();
  }

  #moveCardsBetweenTableaus(sourcePile: Card[], targetPile: Card[], startIndex: number): void {
    const cardsToMove = sourcePile.splice(startIndex);
    targetPile.push(...cardsToMove);
  }

  // Getter for foundation piles by suit (optional helper method)
  public getFoundationPileBySuit(suit: CardSuit): FoundationPile {
    return this.#getFoundationPile(suit);
  }
}
