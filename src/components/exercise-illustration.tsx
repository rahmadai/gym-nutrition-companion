'use client';

import Image from 'next/image';
import { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react';

type ExerciseFrame = { index: number };

type ExerciseIllustrationProps = {
  exerciseId: string;
  exerciseName: string;
  frames?: ReadonlyArray<ExerciseFrame>;
  compact?: boolean;
  showControls?: boolean;
};

const DEFAULT_FRAME_INDICES = [1, 2, 3] as const;

function getFrameIndices(frames?: ReadonlyArray<ExerciseFrame>) {
  const indices = frames
    ?.map((frame) => frame.index)
    .filter((index): index is 1 | 2 | 3 => index === 1 || index === 2 || index === 3)
    .filter((index, position, all) => all.indexOf(index) === position)
    .sort((left, right) => left - right);

  return indices && indices.length > 0 ? indices : [...DEFAULT_FRAME_INDICES];
}

export function ExerciseIllustration({
  exerciseId,
  exerciseName,
  frames,
  compact = false,
  showControls = true,
}: ExerciseIllustrationProps) {
  const frameIndices = useMemo(() => getFrameIndices(frames), [frames]);
  const [framePosition, setFramePosition] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const currentFrameIndex = frameIndices[framePosition] ?? frameIndices[0];

  useEffect(() => {
    if (!isPlaying || frameIndices.length < 2) return;

    const interval = window.setInterval(() => {
      setFramePosition((position) => (position + 1) % frameIndices.length);
    }, 900);

    return () => window.clearInterval(interval);
  }, [frameIndices.length, isPlaying]);

  useEffect(() => {
    if (!compact) {
      frameIndices.forEach((frameIndex) => {
        const image = new window.Image();
        image.src = `/api/exercises/${encodeURIComponent(exerciseId)}/frames/${frameIndex}`;
      });
    }
  }, [compact, exerciseId, frameIndices]);

  function moveFrame(direction: -1 | 1) {
    setFramePosition(
      (position) => (position + direction + frameIndices.length) % frameIndices.length,
    );
  }

  return (
    <div
      className={compact ? 'relative h-12 w-12 shrink-0' : 'relative aspect-square w-full'}
      aria-label={`${exerciseName} movement illustration`}
    >
      <Image
        key={currentFrameIndex}
        src={`/api/exercises/${encodeURIComponent(exerciseId)}/frames/${currentFrameIndex}`}
        alt={`${exerciseName}, frame ${currentFrameIndex} of ${frameIndices.length}`}
        className={compact ? 'rounded-lg bg-muted object-contain p-1' : 'object-contain p-8'}
        fill
        sizes={compact ? '48px' : '(max-width: 672px) 100vw, 672px'}
        unoptimized
      />
      {showControls && !compact && frameIndices.length > 1 && (
        <div className="absolute inset-x-4 bottom-4 flex items-center justify-between rounded-full bg-background/90 p-1 shadow-card">
          <button
            type="button"
            className="flex h-10 w-10 items-center justify-center rounded-full text-primary hover:bg-muted"
            onClick={() => moveFrame(-1)}
            aria-label="Previous illustration frame"
          >
            <ChevronLeft size={20} />
          </button>
          <div className="flex items-center gap-2 text-xs font-semibold text-primary">
            <span aria-live="polite">
              Frame {framePosition + 1} of {frameIndices.length}
            </span>
            <button
              type="button"
              className="flex h-10 w-10 items-center justify-center rounded-full bg-secondary hover:bg-secondary/80"
              onClick={() => setIsPlaying((playing) => !playing)}
              aria-label={isPlaying ? 'Pause illustration' : 'Play illustration'}
            >
              {isPlaying ? <Pause size={17} /> : <Play size={17} />}
            </button>
          </div>
          <button
            type="button"
            className="flex h-10 w-10 items-center justify-center rounded-full text-primary hover:bg-muted"
            onClick={() => moveFrame(1)}
            aria-label="Next illustration frame"
          >
            <ChevronRight size={20} />
          </button>
        </div>
      )}
    </div>
  );
}
