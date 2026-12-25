// Tau Prolog ships no types. These are the few calls the Social DNA uses.
declare module 'tau-prolog' {
  interface Callbacks<T = unknown> {
    success?: (value: T) => void;
    fail?: () => void;
    error?: (error: unknown) => void;
    limit?: () => void;
  }
  interface Sources {
    script?: boolean;
    file?: boolean;
    url?: boolean;
    html?: boolean;
  }
  interface Session {
    consult(program: string, options: Callbacks & Sources): void;
    query(goal: string, callbacks: Callbacks): void;
    answer(callbacks: Callbacks): void;
  }
  const pl: {
    create(limit?: number): Session;
    format_answer(answer: unknown): string;
  };
  export default pl;
}
