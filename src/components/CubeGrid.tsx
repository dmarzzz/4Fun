// A width x height grid of turning ASCII cubes with one component in the middle. The cubes "turn" by
// shifting every row of the drawing one character at a time. Used by the home page (fitted to the window,
// cubes running off its edges) and the about page (free height, the text across the whole middle row).

import React, { useState, useEffect, useRef } from 'react';
import RotatingCube from './RotatingCube';

type CubeGridProps = {
  width: number,
  height: number,
  centerComponent: React.ReactNode,
  cube: string[],
  innerCube: string[],
  textColor: string,
  fitToViewport?: boolean,
  centerLayout?: 'single-cell' | 'full-width',
  showMiddleRowCubes?: boolean,
};

const TICK_MS = 100;
const MIN_SCALE = 0.85; // below this the grid is not shrunk further: the outer cubes run off the window instead

const CubeGrid: React.FC<CubeGridProps> = ({
  width,
  height,
  centerComponent,
  cube,
  innerCube,
  textColor,
  fitToViewport = true,
  centerLayout = 'single-cell',
  showMiddleRowCubes = true,
}) => {
  const [rotation, setRotation] = useState(0);
  const [innerRotation, setInnerRotation] = useState(0);
  const [scale, setScale] = useState(1);
  const contentRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // someone who asked their system for less motion gets the cubes standing still
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const intervalId = setInterval(() => {
      setRotation(rotation => (rotation + 1) % cube[0].length);
      setInnerRotation(rotation => (rotation - 1 + innerCube[0].length) % innerCube[0].length);
    }, TICK_MS);
    return () => clearInterval(intervalId);
  }, [cube, innerCube]);

  useEffect(() => {
    if (!fitToViewport) {
      setScale(1);
      return;
    }
    const contentEl = contentRef.current;
    const parentEl = contentEl?.parentElement;
    if (!contentEl || !parentEl) return;

    const updateScale = () => {
      const parentWidth = parentEl.clientWidth;
      const parentHeight = parentEl.clientHeight;
      const contentWidth = contentEl.scrollWidth;
      const contentHeight = contentEl.scrollHeight;
      if (!parentWidth || !parentHeight || !contentWidth || !contentHeight) return;

      const fit = Math.min(parentWidth / contentWidth, parentHeight / contentHeight, 1);
      const next = Math.max(fit, MIN_SCALE);
      setScale(prev => (Math.abs(prev - next) > 0.01 ? next : prev));
    };

    // measured again whenever the window or the grid changes size (the font arriving changes the grid)
    updateScale();
    const observer = new ResizeObserver(updateScale);
    observer.observe(parentEl);
    observer.observe(contentEl);
    return () => observer.disconnect();
  }, [width, height, cube, innerCube, fitToViewport]);

  if (width % 2 === 0 || height % 2 === 0) {
    return <div>Width and Height must be odd numbers!</div>;
  }

  const middleRowIndex = Math.floor(height / 2);
  const middleColIndex = Math.floor(width / 2);

  const wrapperClasses = fitToViewport
    ? "flex h-full w-full flex-1 items-center justify-center overflow-hidden"
    : "flex w-full max-w-full justify-center items-start";

  // Fitted, the grid keeps its own size and sits in the middle, so what does not fit is cut evenly on both sides.
  const gridClasses = fitToViewport
    ? "grid items-center justify-center gap-2 md:gap-4 p-4 md:p-6 shrink-0"
    : "grid items-center justify-center gap-2 md:gap-4 p-4 md:p-6 max-w-full";

  const gridStyle: React.CSSProperties = {
    gridTemplateRows: `repeat(${height}, auto)`,
    gridTemplateColumns: `repeat(${width}, auto)`,
    ...(fitToViewport
      ? {
          transform: `scale(${scale})`,
          transformOrigin: 'center',
        }
      : {}),
  };

  return (
    <div className={wrapperClasses}>
      <div ref={contentRef} className={gridClasses} style={gridStyle}>
        {Array.from({ length: height }).map((_, rowIndex) =>
          Array.from({ length: width }).map((_, colIndex) => {
            const isMiddleRow = rowIndex === middleRowIndex;
            const isMiddleCol = colIndex === middleColIndex;

            if (isMiddleRow) {
              if (centerLayout === 'full-width') {
                if (colIndex === 0) {
                  return (
                    <div
                      key={`${rowIndex}-${colIndex}`}
                      className="flex w-full justify-center"
                      style={{ gridColumn: `1 / span ${width}` }}
                    >
                      {centerComponent}
                    </div>
                  );
                }
                return null;
              }

              if (isMiddleCol) {
                return (
                  <div key={`${rowIndex}-${colIndex}`}>
                    {centerComponent}
                  </div>
                );
              }

              if (!showMiddleRowCubes) {
                return <div key={`${rowIndex}-${colIndex}`} />;
              }
            }

            return (
              <div key={`${rowIndex}-${colIndex}`} className="flex flex-col items-center justify-center" aria-hidden="true">
                <RotatingCube cube={innerCube} rotation={innerRotation} textColor={textColor} />
                <RotatingCube cube={cube} rotation={rotation} textColor={textColor} />
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

export default CubeGrid;
