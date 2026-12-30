import { useState } from 'react';
import Button from '../../components/ui/Button.jsx';
import Card from '../../components/ui/Card.jsx';
import { demo } from '../../content/tour.js';
import { useTour } from '../../context/TourContext.jsx';

// "See how it works": a short video, three plain steps, and the way to start the guided tour.
export default function DemoSection() {
  const { start, status } = useTour();
  const [failed, setFailed] = useState(false);

  return (
    <section aria-labelledby="demo-title" className="flex flex-col gap-4">
      <div>
        <h2 id="demo-title" className="text-xl">{demo.title}</h2>
        <p className="text-muted">{demo.intro}</p>
      </div>

      <div className="grid items-start gap-5 lg:grid-cols-[1.5fr_1fr]">
        <div className="overflow-hidden rounded-lg border border-line bg-ink">
          {failed ? (
            <p className="grid aspect-video place-items-center px-6 text-center text-sm text-white">{demo.noVideo}</p>
          ) : (
            <video
              className="block aspect-video w-full bg-ink"
              controls
              playsInline
              preload="metadata"
              poster={demo.src.poster}
              aria-label={demo.videoLabel}
              onError={() => setFailed(true)}
            >
              <source src={demo.src.mp4} type="video/mp4" onError={() => setFailed(true)} />
            </video>
          )}
        </div>

        <div className="flex flex-col gap-4">
          <ol className="m-0 flex list-none flex-col gap-3 p-0">
            {demo.chapters.map((chapter, i) => (
              <li key={chapter.title} className="flex gap-3">
                <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-action font-mono text-sm font-semibold text-white">{i + 1}</span>
                <div className="min-w-0">
                  <p className="font-semibold">{chapter.title}</p>
                  <p className="text-sm text-muted">{chapter.text}</p>
                </div>
              </li>
            ))}
          </ol>
          <Card className="flex flex-col gap-2 bg-action-soft">
            <p className="font-semibold">{demo.tourTitle}</p>
            <p className="text-sm text-muted">{demo.tourText}</p>
            <Button sound="start" className="self-start" onClick={start}>
              {status === 'done' || status === 'dismissed' ? demo.tourAgain : demo.tourButton}
            </Button>
          </Card>
        </div>
      </div>
    </section>
  );
}
