import Dialog from '../ui/Dialog.jsx';
import Button from '../ui/Button.jsx';
import { tour } from '../../content/tour.js';
import { useTour } from '../../context/TourContext.jsx';

const W = tour.welcome;

// Asked once, on Home, of someone who has not made a contest yet.
export default function TourWelcome({ open }) {
  const { status, start, stop } = useTour();
  // The pop-up also reports "closed" when the tour starts and hides it, so only a close made while still unanswered counts as "Not now".
  const dismiss = () => status === 'idle' && stop('dismissed');
  return (
    <Dialog open={open} onClose={dismiss} title={W.title}>
      <div className="flex flex-col gap-4 px-5 py-5 sm:px-6">
        <p>{W.text}</p>
        <div className="flex flex-wrap gap-3">
          <Button sound="start" onClick={start}>{W.start}</Button>
          <Button variant="ghost" onClick={() => stop('dismissed')}>{W.later}</Button>
        </div>
        <p className="text-sm text-muted">{W.note}</p>
      </div>
    </Dialog>
  );
}
