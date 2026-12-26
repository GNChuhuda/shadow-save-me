export type Direction = 'up' | 'down' | 'left' | 'right';

export interface Point {
  readonly x: number;
  readonly y: number;
}

/** Which coordinates are reversed in the destination courtyard. */
export type MirrorAxis = 'lr' | 'ud';

export interface GameState {
  readonly levelId: string;
  readonly path: readonly Point[];
  /** Only switchable mirrors record an axis alongside each footprint. */
  readonly mirrorTrail?: readonly MirrorAxis[];
  readonly firstSeal?: { readonly tile: string; readonly turn: number };
  readonly doorUnlockedAt: number | null;
  readonly won: boolean;
}

export type MoveEvent =
  | 'already-won'
  | 'wall-blocked'
  | 'floor-blocked'
  | 'pulse-blocked'
  | 'bridge-blocked'
  | 'echo-gate-blocked'
  | 'exit-door-blocked'
  | 'moved'
  | 'echo-gate-passed'
  | 'mirror-flipped'
  | 'seal-lit'
  | 'door-unlocked'
  | 'ghost-appeared'
  | 'far-ghost-appeared'
  | 'standing-on-a'
  | 'standing-on-b-without-ghost'
  | 'won';

export interface StepResult {
  readonly state: GameState;
  readonly moved: boolean;
  readonly event: MoveEvent;
  readonly gate?: {
    readonly tile: string;
    readonly ghostSwitch: string;
  };
  readonly pulse?: '1' | '2';
  /** Fragile tiles that collapsed during this step because the echo stepped on them. */
  readonly collapsed?: readonly Point[];
  /** The echo gate's switch the player just stepped on. */
  readonly switchTile?: string;
}
