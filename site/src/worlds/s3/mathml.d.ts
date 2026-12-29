import type { HTMLAttributes } from 'react';

declare module 'react' {
  namespace JSX {
    interface IntrinsicElements {
      math: HTMLAttributes<MathMLElement> & { display?: 'block' | 'inline' };
      mi: HTMLAttributes<MathMLElement>;
      mo: HTMLAttributes<MathMLElement>;
      mn: HTMLAttributes<MathMLElement>;
      mrow: HTMLAttributes<MathMLElement>;
      mfrac: HTMLAttributes<MathMLElement>;
      munder: HTMLAttributes<MathMLElement>;
      msub: HTMLAttributes<MathMLElement>;
      mover: HTMLAttributes<MathMLElement>;
    }
  }
}
