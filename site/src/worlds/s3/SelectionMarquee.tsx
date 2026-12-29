import { forwardRef } from 'react';

export const SelectionMarquee = forwardRef<HTMLDivElement>(
  function SelectionMarquee(_props, ref) {
    return (
      <div
        ref={ref}
        className="s3-selection-marquee"
        aria-hidden="true"
        style={{ display: 'none' }}
      >
        <span className="s3-selection-marquee__corner s3-selection-marquee__corner--tl" />
        <span className="s3-selection-marquee__corner s3-selection-marquee__corner--tr" />
        <span className="s3-selection-marquee__corner s3-selection-marquee__corner--bl" />
        <span className="s3-selection-marquee__corner s3-selection-marquee__corner--br" />
        <span className="s3-selection-marquee__count s3-mono" data-marquee-count>
          0
        </span>
      </div>
    );
  }
);
