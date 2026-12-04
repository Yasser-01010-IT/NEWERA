export interface LithaColors {
  green?: string;
  'green-dark'?: string;
  cream?: string;
  coffee?: string;
  'coffee-light'?: string;
  crema?: string;
  steel?: string;
  text?: string;
  backdrop?: string;
  radius?: string;
  font?: string;
}

export type LithaDrink = 'espresso' | 'lungo' | 'cappuccino';

export interface LithaOptions {
  /** Which drink to pour. Changes the glass height and the colour. */
  drink?: LithaDrink;
  /** Small caps line above the machine. */
  title?: string;
  /** Rotating messages shown while loading. */
  messages?: string[];
  /** Message shown once `finish()` is called. */
  readyMessage?: string;
  /** Label of the button shown in the ready state. */
  dismissLabel?: string;
  /** CSS custom property overrides, without the `--litha-` prefix. */
  colors?: LithaColors | null;
  /** Where to append the modal. Defaults to `document.body`. */
  container?: HTMLElement | null;
  /** Focus the dismiss button once the coffee is ready. Default false. */
  autoFocus?: boolean;
  /** Dismiss automatically a moment after `finish()`. Default true. */
  dismissOnFinish?: boolean;
  /** Allow clicking the backdrop to dismiss, once ready. Default false. */
  closeOnBackdrop?: boolean;
  /** Optional sound. Off by default. */
  sound?: boolean;
  /** Cycle through `messages` while loading. Default true. */
  rotateMessages?: boolean;
}

export declare const DEFAULT_MESSAGES: string[];
export declare const DRINK_NAMES: LithaDrink[];

export declare class LithaCoffeeLoader {
  constructor(options?: LithaOptions);
  readonly state: 'idle' | 'pouring' | 'ready';
  readonly mode: 'indeterminate' | 'determinate';
  readonly progress: number;
  start(): this;
  setProgress(value: number): this;
  finish(): this;
  stop(): this;
  destroy(): this;
  progressHandler(): (loaded: number, total: number) => void;
  static wrap<T>(promise: Promise<T>, options?: LithaOptions): Promise<T>;
}

export default LithaCoffeeLoader;
