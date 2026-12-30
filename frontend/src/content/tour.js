import { ROUTES } from '../config/routes';

/*
  The first-time tour. Every word the tour shows is here.

  A step is one highlighted thing on one page:
    target   data-tour="..." on the element to highlight (no target = a centred card)
    page     the path the step belongs to. If the person is somewhere else, the tour pauses.
    resume   where "Continue" takes them when they wandered off
    advance  'next'            a Next button
             'click'           the person clicks the highlighted thing
             { route: path }   the tour moves on by itself when that page opens
    side     where the card sits next to the target: 'bottom' (default) | 'top'
    mission  which part of the tour the step belongs to (shown as a small label)
*/

export const tour = {
  labels: {
    next: 'Next',
    skipStep: 'Skip this step',
    back: 'Back',
    skip: 'Skip tour',
    finish: 'Finish',
    stepOf: (n, total) => `Step ${n} of ${total}`,
    clickHint: 'Click the highlighted button to continue.',
    waiting: 'Looking for it on this page…',
    pausedTitle: 'Tour paused',
    pausedText: 'You left the page the tour was on.',
    resume: 'Continue tour',
    exit: 'Exit',
    close: 'Close tour',
    region: 'Guided tour',
  },

  welcome: {
    title: 'Welcome to Medhavega',
    text: 'Want a two-minute tour? We will walk you through making two real contests: a Test and a Versus, both for many devices. You can leave any time.',
    start: 'Start the tour',
    later: 'Not now',
    note: 'You can start it again any time from the “See how it works” section on Home.',
  },

  missions: {
    basics: 'Getting started',
    test: 'Contest 1 · Test',
    versus: 'Contest 2 · Versus',
  },

  steps: [
    // ----- the basics
    {
      id: 'welcome', mission: 'basics', page: ROUTES.home, advance: 'next',
      title: 'Let us make your first contest',
      text: 'A Test is for everyone answering on their own phone. A Versus is two teams racing against each other. We will build one of each. Each takes about a minute.',
    },
    {
      id: 'nav-start', mission: 'basics', page: ROUTES.home, target: 'nav-start', advance: { route: ROUTES.start },
      title: 'Everything starts here',
      text: '“Create contest” is where you pick how to play and where your questions live. Click it.',
    },
    {
      id: 'questions', mission: 'basics', page: ROUTES.start, target: 'questions-bank', advance: 'next', side: 'top',
      title: 'Your question bank',
      text: 'Questions are written once and used in any contest. Add them one by one with “Add a question”, or import many from a spreadsheet. You need at least one to run a contest.',
    },
    {
      id: 'mode-multi-1', mission: 'basics', page: ROUTES.start, target: 'mode-multi', advance: { route: ROUTES.dashboard },
      title: 'Choose multi device',
      text: 'Multi device means players join from their own phones with a QR code or a PIN. One screen is for a classroom projector. Click “Choose multi device”.',
    },

    // ----- contest 1: test
    {
      id: 't-type', mission: 'test', page: ROUTES.dashboard, resume: ROUTES.start, target: 'type-test', advance: 'click',
      title: 'Pick “Test”',
      text: 'In a Test, every player answers at their own pace and the best score wins. Click “Test”.',
    },
    {
      id: 't-name', mission: 'test', page: ROUTES.dashboard, resume: ROUTES.start, target: 'setup-name', advance: 'next',
      title: 'Name your contest',
      text: 'Players see this name when they join. Type something like “Class 10 Maths Quiz”.',
    },
    {
      id: 't-players', mission: 'test', page: ROUTES.dashboard, resume: ROUTES.start, target: 'setup-players', advance: 'next',
      title: 'How many players?',
      text: 'Set the most players who can join. The limit comes from your account. The switches below it control automatic next question and written-answer checking.',
    },
    {
      id: 't-pin', mission: 'test', page: ROUTES.dashboard, resume: ROUTES.start, target: 'setup-pin', advance: 'next',
      title: 'A PIN keeps strangers out',
      text: 'Players need this PIN to get in, so only people you tell can join. Choose 4 or more characters and share it with your players.',
    },
    {
      id: 't-questions', mission: 'test', page: ROUTES.dashboard, resume: ROUTES.start, target: 'setup-questions', advance: 'next', side: 'top',
      title: 'Choose the questions',
      text: 'Add the questions this contest will ask, in the order you want. No questions yet? Use the Create contest page to add some, then come back.',
    },
    {
      id: 't-create', mission: 'test', page: ROUTES.dashboard, resume: ROUTES.start, target: 'setup-create', advance: { route: ROUTES.scan }, side: 'top',
      title: 'Create it',
      text: 'Click “Create and show QR”. If something is missing, a red message will say what.',
    },
    {
      id: 't-qr', mission: 'test', page: ROUTES.scan, resume: ROUTES.home, target: 'qr-cards', advance: 'next',
      title: 'This is what players scan',
      text: 'Players scan this QR code with their phone camera, or open the link and type the join code. Their names appear below it as they join.',
    },
    {
      id: 't-code', mission: 'test', page: ROUTES.scan, resume: ROUTES.home, target: 'qr-codes-info', advance: 'next',
      title: 'Join code and PIN',
      text: 'Anyone without a camera can type this code on the join page, plus the PIN you set.',
    },
    {
      id: 't-start', mission: 'test', page: ROUTES.scan, resume: ROUTES.home, target: 'qr-start', advance: 'next', side: 'top',
      title: 'Start when ready',
      text: 'This button lights up once someone has joined. Everyone sees a 3, 2, 1 countdown, then the contest begins. You will not press it now, so we can make the second contest.',
    },
    {
      id: 't-done', mission: 'test', page: ROUTES.scan, resume: ROUTES.home, advance: 'next', next: 'Make a Versus contest', go: ROUTES.start,
      title: 'Your Test contest is ready',
      text: 'It stays saved under “Open contests” on Home, so you can come back to it. Next, a Versus contest.',
    },

    // ----- contest 2: versus
    {
      id: 'v-mode', mission: 'versus', page: ROUTES.start, target: 'mode-multi', advance: { route: ROUTES.dashboard },
      title: 'Multi device again',
      text: 'Click “Choose multi device” once more.',
    },
    {
      id: 'v-type', mission: 'versus', page: ROUTES.dashboard, resume: ROUTES.start, target: 'type-versus', advance: 'click',
      title: 'Pick “Versus”',
      text: 'Two teams answer the same questions, and the first team to win more than half of them takes the match. Click “Versus”.',
    },
    {
      id: 'v-teams', mission: 'versus', page: ROUTES.dashboard, resume: ROUTES.start, target: 'setup-teams', advance: 'next',
      title: 'Teams',
      text: 'Name the two teams, and set how many players each team can have. You can also decide whether the other team may still answer after one team has.',
    },
    {
      id: 'v-name', mission: 'versus', page: ROUTES.dashboard, resume: ROUTES.start, target: 'setup-name', advance: 'next',
      title: 'Name, PIN and questions',
      text: 'Same as before: give the contest a name, set a PIN, and choose the questions further down.',
    },
    {
      id: 'v-create', mission: 'versus', page: ROUTES.dashboard, resume: ROUTES.start, target: 'setup-create', advance: { route: ROUTES.scan }, side: 'top',
      title: 'Create it',
      text: 'Click “Create and show QR”.',
    },
    {
      id: 'v-qr', mission: 'versus', page: ROUTES.scan, resume: ROUTES.home, target: 'qr-cards', advance: 'next',
      title: 'One QR code per team',
      text: 'Each team has its own QR code. A player who scans the blue code joins Blue, and the red code puts them on Red. You can move players between teams from here.',
    },
    {
      id: 'v-done', mission: 'versus', page: ROUTES.scan, resume: ROUTES.home, advance: 'next', next: 'Finish',
      title: 'You are ready to host',
      text: 'Both contests are saved on Home. Once at least one player is on each team, press Start. You can replay this tour any time from Home.',
    },
  ],
};

// The "See how it works" section on Home.
export const demo = {
  title: 'See how it works',
  intro: 'A one-minute look at making a contest, sharing the QR code and running it.',
  videoLabel: 'Short demo video: how to use Medhavega',
  noVideo: 'The video could not be loaded. The guided tour below shows the same steps in the real app.',
  chapters: [
    { title: 'Create', text: 'Add questions, choose one screen or many devices, set a PIN.' },
    { title: 'Invite', text: 'Players scan a QR code or type the join code. One QR per team in a Versus.' },
    { title: 'Run', text: 'A countdown starts it, the timer and scores update live, and you can pause, skip or end any time.' },
  ],
  tourTitle: 'Rather try it yourself?',
  tourText: 'The guided tour highlights each button on the real pages and takes you through your first Test and Versus contest.',
  tourButton: 'Take the guided tour',
  tourAgain: 'Take the tour again',
  src: { mp4: '/demo/medhavega-demo.mp4', poster: '/demo/medhavega-demo-poster.jpg' },
};

export const tourStepCount = tour.steps.length;
