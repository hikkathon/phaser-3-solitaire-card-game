import { ASSET_KEYS } from '../constants/assets';
import { GameEvents } from '../constants/events';
import {
  BOX_OUTLINE_WIDTH,
  BOX_STROKE_ALPHA,
  CARD_BACK_FRAME,
  CARD_BOX_HEIGHT,
  CARD_BOX_WIDTH,
  CARD_STACK_OFFSET,
  CARD_ZONE_HEIGHT,
  CARD_ZONE_WIDTH,
  DEBUG,
  DISCARD_BOTTOM_CARD_INDEX,
  DISCARD_PILE_X_POSITION,
  DISCARD_PILE_Y_POSITION,
  DISCARD_TOP_CARD_INDEX,
  DRAGGED_CARD_ALPHA,
  DRAW_PILE_CARD_OFFSET,
  DRAW_PILE_MAX_VISIBLE_CARDS,
  DRAW_PILE_X_POSITION,
  DRAW_PILE_Y_POSITION,
  FOUNDATION_PILE_X_POSITIONS,
  FOUNDATION_PILE_Y_POSITION,
  FOUNDATION_ZONE_HEIGHT,
  FOUNDATION_ZONE_WIDTH,
  SCALE,
  SUIT_FRAMES,
  TABLEAU_PILE_SPACING,
  TABLEAU_PILE_X_POSITION,
  TABLEAU_PILE_Y_POSITION,
  TABLEAU_ZONE_HEIGHT,
  TABLEAU_ZONE_START_X,
  TABLEAU_ZONE_START_Y,
  TABLEAU_ZONE_WIDTH,
  ZONE_TYPE,
  ZoneType,
} from '../constants/game';
import { SCENE_KEYS } from '../constants/scenes';
import { Card } from '../core/card';
import { EventBus } from '../core/event-bus';
import { FoundationPile } from '../core/foundation-pile';
import { Solitaire } from '../core/solitaire';
import { BaseScene } from './BaseScene';

export class Game extends BaseScene {
  camera: Phaser.Cameras.Scene2D.Camera;
  background: Phaser.GameObjects.Image;

  #solitaire!: Solitaire;
  #drawPileCards!: Phaser.GameObjects.Image[];
  #discardPileCards!: Phaser.GameObjects.Image[];
  #foundationPileCards!: Phaser.GameObjects.Image[];
  #tableauContainers!: Phaser.GameObjects.Container[];

  constructor() {
    super(SCENE_KEYS.GAME);
  }

  create(): void {
    this.camera = this.cameras.main;
    this.camera.setBackgroundColor(0x00ff00);

    this.background = this.add.image(0, 0, ASSET_KEYS.BACKGROUND);
    this.background.setAlpha(0.5);

    this.#solitaire = new Solitaire();
    this.#solitaire.newGame();

    this.#createDrawPile();
    this.#createDiscardPile();
    this.#createFoundationPiles();
    this.#createTableauPiles();
    this.#createDragEvents();
    this.#createDropZones();

    super.create();
    EventBus.emit(GameEvents.SCENE.READY, this);
  }

  changeScene(): void {
    this.scene.start(SCENE_KEYS.GAME_OVER);
  }

  override refreshLayout(): void {
    if (!this.background) return;
    this.setBackgroundCover(this.background);
  }

  #createDrawPile(): void {
    this.#drawCardLocationBox(DRAW_PILE_X_POSITION, DRAW_PILE_Y_POSITION);

    this.#drawPileCards = [];
    for (let i = 0; i < DRAW_PILE_MAX_VISIBLE_CARDS; i += 1) {
      const x = DRAW_PILE_X_POSITION + i * DRAW_PILE_CARD_OFFSET;
      this.#drawPileCards.push(this.#createCard(x, DRAW_PILE_Y_POSITION, false));
    }

    this.#createDrawZone();
  }

  #createDrawZone(): void {
    const drawZone = this.add
      .zone(0, 0, CARD_ZONE_WIDTH, CARD_ZONE_HEIGHT)
      .setOrigin(0)
      .setInteractive();

    drawZone.on(Phaser.Input.Events.POINTER_DOWN, () => {
      this.#handleDrawPileClick();
    });

    if (DEBUG) {
      this.#debugDrawZone(drawZone);
    }
  }

  #handleDrawPileClick(): void {
    if (this.#solitaire.drawPile.length === 0 && this.#solitaire.discardPile.length === 0) {
      return;
    }

    if (this.#solitaire.drawPile.length === 0) {
      this.#solitaire.shuffleDiscardPile();
      this.#hideDiscardPileCards();
      this.#showCardsInDrawPile();
      return;
    }

    this.#solitaire.drawCard();
    this.#showCardsInDrawPile();
    this.#updateDiscardPileCards();
  }

  #createDiscardPile(): void {
    this.#drawCardLocationBox(DISCARD_PILE_X_POSITION, DISCARD_PILE_Y_POSITION);

    this.#discardPileCards = [
      this.#createCard(DISCARD_PILE_X_POSITION, DISCARD_PILE_Y_POSITION, true).setVisible(false),
      this.#createCard(DISCARD_PILE_X_POSITION, DISCARD_PILE_Y_POSITION, true).setVisible(false),
    ];
  }

  #createFoundationPiles(): void {
    this.#foundationPileCards = [];

    FOUNDATION_PILE_X_POSITIONS.forEach(x => {
      this.#drawCardLocationBox(x, FOUNDATION_PILE_Y_POSITION);
      const card = this.#createCard(x, FOUNDATION_PILE_Y_POSITION, false).setVisible(false);
      this.#foundationPileCards.push(card);
    });
  }

  #createTableauPiles(): void {
    this.#tableauContainers = [];

    this.#solitaire.tableauPiles.forEach((pile, pileIndex) => {
      const x = TABLEAU_PILE_X_POSITION + pileIndex * TABLEAU_PILE_SPACING;
      const tableauContainer = this.add.container(x, TABLEAU_PILE_Y_POSITION, []);
      this.#tableauContainers.push(tableauContainer);

      this.#createTableauCards(pile, pileIndex, tableauContainer);
    });
  }

  #createTableauCards(
    pile: Card[],
    pileIndex: number,
    container: Phaser.GameObjects.Container
  ): void {
    pile.forEach((card, cardIndex) => {
      const cardGameObject = this.#createCard(
        0,
        cardIndex * CARD_STACK_OFFSET,
        false,
        cardIndex,
        pileIndex
      );

      container.add(cardGameObject);

      if (card.isFaceUp) {
        cardGameObject.setFrame(this.#getCardFrame(card));
        this.input.setDraggable(cardGameObject);
      }
    });
  }

  #drawCardLocationBox(x: number, y: number): void {
    this.add
      .rectangle(x, y, CARD_BOX_WIDTH, CARD_BOX_HEIGHT)
      .setOrigin(0)
      .setStrokeStyle(BOX_OUTLINE_WIDTH, 0x000000, BOX_STROKE_ALPHA);
  }

  #createCard(
    x: number,
    y: number,
    draggable: boolean,
    cardIndex?: number,
    pileIndex?: number
  ): Phaser.GameObjects.Image {
    return this.add
      .image(x, y, ASSET_KEYS.CARDS, CARD_BACK_FRAME)
      .setOrigin(0)
      .setScale(SCALE)
      .setInteractive({ draggable })
      .setData({ x, y, cardIndex, pileIndex });
  }

  #createDragEvents(): void {
    this.#createDragStartEventListener();
    this.#createOnDragEventListener();
    this.#createDragEndEventListener();
    this.#createDropEventListener();
  }

  #createDragStartEventListener(): void {
    this.input.on(
      Phaser.Input.Events.DRAG_START,
      (pointer: Phaser.Input.Pointer, gameObject: Phaser.GameObjects.Image) => {
        gameObject.setData({ x: gameObject.x, y: gameObject.y });

        const tableauPileIndex = gameObject.getData('pileIndex') as number | undefined;
        if (tableauPileIndex !== undefined) {
          this.#tableauContainers[tableauPileIndex].setDepth(2);
        } else {
          gameObject.setDepth(2);
        }

        gameObject.setAlpha(DRAGGED_CARD_ALPHA);
      }
    );
  }

  #createOnDragEventListener(): void {
    this.input.on(
      Phaser.Input.Events.DRAG,
      (
        pointer: Phaser.Input.Pointer,
        gameObject: Phaser.GameObjects.Image,
        dragX: number,
        dragY: number
      ) => {
        gameObject.setPosition(dragX, dragY);
        gameObject.setDepth(0);

        const tableauPileIndex = gameObject.getData('pileIndex') as number | undefined;
        const cardIndex = gameObject.getData('cardIndex') as number;

        if (tableauPileIndex !== undefined) {
          this.#moveStackedCards(tableauPileIndex, cardIndex, dragX, dragY);
        }
      }
    );
  }

  #moveStackedCards(
    tableauPileIndex: number,
    cardIndex: number,
    dragX: number,
    dragY: number
  ): void {
    const numberOfCardsToMove = this.#getNumberOfCardsToMoveAsPartOfStack(
      tableauPileIndex,
      cardIndex
    );

    for (let i = 1; i <= numberOfCardsToMove; i += 1) {
      const cardToMove = this.#tableauContainers[tableauPileIndex].getAt<Phaser.GameObjects.Image>(
        cardIndex + i
      );

      cardToMove.setPosition(dragX, dragY + CARD_STACK_OFFSET * i);
    }
  }

  #createDragEndEventListener(): void {
    this.input.on(
      Phaser.Input.Events.DRAG_END,
      (pointer: Phaser.Input.Pointer, gameObject: Phaser.GameObjects.Image) => {
        const tableauPileIndex = gameObject.getData('pileIndex') as number | undefined;

        this.#resetCardDepth(tableauPileIndex, gameObject);

        if (gameObject.active) {
          this.#resetCardPosition(gameObject, tableauPileIndex);
        }
      }
    );
  }

  #resetCardDepth(
    tableauPileIndex: number | undefined,
    gameObject: Phaser.GameObjects.Image
  ): void {
    if (tableauPileIndex !== undefined) {
      this.#tableauContainers[tableauPileIndex].setDepth(0);
    } else {
      gameObject.setDepth(0);
    }
  }

  #resetCardPosition(
    gameObject: Phaser.GameObjects.Image,
    tableauPileIndex: number | undefined
  ): void {
    const originalX = gameObject.getData('x') as number;
    const originalY = gameObject.getData('y') as number;

    gameObject.setPosition(originalX, originalY);
    gameObject.setAlpha(1);

    if (tableauPileIndex !== undefined) {
      this.#resetStackedCardsPosition(tableauPileIndex, gameObject.getData('cardIndex') as number);
    }
  }

  #resetStackedCardsPosition(tableauPileIndex: number, cardIndex: number): void {
    const numberOfCardsToMove = this.#getNumberOfCardsToMoveAsPartOfStack(
      tableauPileIndex,
      cardIndex
    );

    for (let i = 1; i <= numberOfCardsToMove; i += 1) {
      const cardToMove = this.#tableauContainers[tableauPileIndex].getAt<Phaser.GameObjects.Image>(
        cardIndex + i
      );

      cardToMove.setPosition(cardToMove.getData('x') as number, cardToMove.getData('y') as number);
    }
  }

  #getNumberOfCardsToMoveAsPartOfStack(tableauPileIndex: number, cardIndex: number): number {
    if (tableauPileIndex !== undefined) {
      const lastCardIndex = this.#tableauContainers[tableauPileIndex].length - 1;
      return lastCardIndex === cardIndex ? 0 : lastCardIndex - cardIndex;
    }
    return 0;
  }

  #createDropZones(): void {
    this.#createFoundationDropZone();
    this.#createTableauDropZones();
  }

  #createFoundationDropZone(): void {
    const zone = this.add
      .zone(350, 0, FOUNDATION_ZONE_WIDTH, FOUNDATION_ZONE_HEIGHT)
      .setOrigin(0)
      .setRectangleDropZone(FOUNDATION_ZONE_WIDTH, FOUNDATION_ZONE_HEIGHT)
      .setData({ zoneType: ZONE_TYPE.FOUNDATION });

    if (DEBUG) {
      this.add.rectangle(350, 0, zone.width, zone.height, 0xff0000, 0.2).setOrigin(0);
    }
  }

  #createTableauDropZones(): void {
    for (let i = 0; i < 7; i += 1) {
      const x = TABLEAU_ZONE_START_X + i * TABLEAU_PILE_SPACING;
      const zone = this.add
        .zone(x, TABLEAU_ZONE_START_Y, TABLEAU_ZONE_WIDTH, TABLEAU_ZONE_HEIGHT)
        .setOrigin(0)
        .setRectangleDropZone(TABLEAU_ZONE_WIDTH, TABLEAU_ZONE_HEIGHT)
        .setData({
          zoneType: ZONE_TYPE.TABLEAU,
          tableauIndex: i,
        })
        .setDepth(-1);

      if (DEBUG) {
        this.add
          .rectangle(x, TABLEAU_ZONE_START_Y, zone.width, zone.height, 0xff0000, 0.5)
          .setOrigin(0);
      }
    }
  }

  #createDropEventListener(): void {
    this.input.on(
      Phaser.Input.Events.DROP,
      (
        pointer: Phaser.Input.Pointer,
        gameObject: Phaser.GameObjects.Image,
        dropZone: Phaser.GameObjects.Zone
      ) => {
        const zoneType = dropZone.getData('zoneType') as ZoneType;

        if (zoneType === ZONE_TYPE.FOUNDATION) {
          this.#handleMoveCardToFoundation(gameObject);
        } else {
          const tableauIndex = dropZone.getData('tableauIndex') as number;
          this.#handleMoveCardTableau(gameObject, tableauIndex);
        }
      }
    );
  }

  #handleMoveCardToFoundation(gameObject: Phaser.GameObjects.Image): void {
    const tableauPileIndex = gameObject.getData('pileIndex') as number | undefined;
    const isCardFromDiscardPile = tableauPileIndex === undefined;

    const isValidMove = isCardFromDiscardPile
      ? this.#solitaire.playDiscardPileCardToFoundation()
      : this.#solitaire.moveTableauCardToFoundation(tableauPileIndex);

    if (!isValidMove) {
      return;
    }

    if (isCardFromDiscardPile) {
      this.#updateCardGameObjectsInDiscardPile();
    } else {
      this.#handleRevealingNewTableauCards(tableauPileIndex as number);
    }

    if (!isCardFromDiscardPile) {
      gameObject.destroy();
    }

    this.#updateFoundationPiles();
  }

  #handleMoveCardTableau(
    gameObject: Phaser.GameObjects.Image,
    targetTableauPileIndex: number
  ): void {
    const tableauPileIndex = gameObject.getData('pileIndex') as number | undefined;
    const tableauCardIndex = gameObject.getData('cardIndex') as number;
    const isCardFromDiscardPile = tableauPileIndex === undefined;
    const originalTargetPileSize = this.#tableauContainers[targetTableauPileIndex].length;

    const isValidMove = isCardFromDiscardPile
      ? this.#solitaire.playDiscardPileCardToTableau(targetTableauPileIndex)
      : this.#solitaire.moveTableauCardsToAnotherTableau(
          tableauPileIndex!,
          tableauCardIndex,
          targetTableauPileIndex
        );

    if (!isValidMove) {
      return;
    }

    if (isCardFromDiscardPile) {
      this.#handleDiscardPileCardToTableau(
        gameObject,
        targetTableauPileIndex,
        originalTargetPileSize
      );
    } else {
      this.#handleTableauCardToTableau(
        tableauPileIndex!,
        tableauCardIndex,
        targetTableauPileIndex,
        originalTargetPileSize
      );
    }
  }

  #handleDiscardPileCardToTableau(
    gameObject: Phaser.GameObjects.Image,
    targetTableauPileIndex: number,
    originalTargetPileSize: number
  ): void {
    const card = this.#createCard(
      0,
      originalTargetPileSize * CARD_STACK_OFFSET,
      true,
      originalTargetPileSize,
      targetTableauPileIndex
    );

    card.setFrame(gameObject.frame);
    this.#tableauContainers[targetTableauPileIndex].add(card);
    this.#updateCardGameObjectsInDiscardPile();
  }

  #handleTableauCardToTableau(
    sourceTableauPileIndex: number,
    sourceCardIndex: number,
    targetTableauPileIndex: number,
    originalTargetPileSize: number
  ): void {
    const numberOfCardsToMove = this.#getNumberOfCardsToMoveAsPartOfStack(
      sourceTableauPileIndex,
      sourceCardIndex
    );

    for (let i = 0; i <= numberOfCardsToMove; i += 1) {
      const cardGameObject =
        this.#tableauContainers[sourceTableauPileIndex].getAt<Phaser.GameObjects.Image>(
          sourceCardIndex
        );

      this.#tableauContainers[sourceTableauPileIndex].removeAt(sourceCardIndex);
      this.#tableauContainers[targetTableauPileIndex].add(cardGameObject);

      const cardIndex = originalTargetPileSize + i;
      cardGameObject.setData({
        x: 0,
        y: cardIndex * CARD_STACK_OFFSET,
        cardIndex,
        pileIndex: targetTableauPileIndex,
      });
    }

    this.#tableauContainers[sourceTableauPileIndex].setDepth(0);
    this.#handleRevealingNewTableauCards(sourceTableauPileIndex);
  }

  #updateCardGameObjectsInDiscardPile(): void {
    const topCard = this.#discardPileCards[DISCARD_TOP_CARD_INDEX];
    const bottomCard = this.#discardPileCards[DISCARD_BOTTOM_CARD_INDEX];

    topCard.setFrame(bottomCard.frame).setVisible(bottomCard.visible);

    const discardPileCard = this.#solitaire.discardPile[this.#solitaire.discardPile.length - 2];

    if (discardPileCard === undefined) {
      bottomCard.setVisible(false);
    } else {
      bottomCard.setFrame(this.#getCardFrame(discardPileCard)).setVisible(true);
    }
  }

  #handleRevealingNewTableauCards(tableauPileIndex: number): void {
    this.#tableauContainers[tableauPileIndex].setDepth(0);

    const flipTableauCard = this.#solitaire.flipTopTableauCard(tableauPileIndex);
    if (flipTableauCard) {
      const tableauPile = this.#solitaire.tableauPiles[tableauPileIndex];
      const tableauCard = tableauPile[tableauPile.length - 1];
      const cardGameObject = this.#tableauContainers[
        tableauPileIndex
      ].getAt<Phaser.GameObjects.Image>(tableauPile.length - 1);

      cardGameObject.setFrame(this.#getCardFrame(tableauCard));
      this.input.setDraggable(cardGameObject);
    }
  }

  #updateFoundationPiles(): void {
    this.#solitaire.foundationPiles.forEach((pile: FoundationPile, pileIndex: number) => {
      if (pile.value === 0) {
        return;
      }

      this.#foundationPileCards[pileIndex].setVisible(true).setFrame(this.#getCardFrame(pile));
    });
  }

  #showCardsInDrawPile(): void {
    const numberOfCardsToShow = Math.min(
      this.#solitaire.drawPile.length,
      DRAW_PILE_MAX_VISIBLE_CARDS
    );

    this.#drawPileCards.forEach((card, cardIndex) => {
      card.setVisible(cardIndex < numberOfCardsToShow);
    });
  }

  #updateDiscardPileCards(): void {
    const bottomCard = this.#discardPileCards[DISCARD_BOTTOM_CARD_INDEX];
    const topCard = this.#discardPileCards[DISCARD_TOP_CARD_INDEX];

    bottomCard.setFrame(topCard.frame).setVisible(topCard.visible);

    const card = this.#solitaire.discardPile[this.#solitaire.discardPile.length - 1];
    topCard.setFrame(this.#getCardFrame(card)).setVisible(true);
  }

  #hideDiscardPileCards(): void {
    this.#discardPileCards.forEach(card => card.setVisible(false));
  }

  #debugDrawZone(drawZone: Phaser.GameObjects.Zone): void {
    this.add
      .rectangle(drawZone.x, drawZone.y, drawZone.width, drawZone.height, 0xff0000, 0.5)
      .setOrigin(0);
  }

  #getCardFrame(data: Card | FoundationPile): number {
    return SUIT_FRAMES[data.suit] + data.value - 1;
  }
}
