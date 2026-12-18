import type { HowItWorksStep, SampleJourneyStage } from '@/types/landing';

export const HOW_IT_WORKS_STEPS: HowItWorksStep[] = [
  {
    step: '01',
    title: 'Tell Us What You Need',
    description:
      'Submit an inquiry with your selected services, care goals, and preferred travel window.',
  },
  {
    step: '02',
    title: 'Connect With Your Concierge',
    description:
      'Our concierge team contacts you directly to understand your requirements, preferences, and questions.',
  },
  {
    step: '03',
    title: 'Explore Your Options',
    description:
      'Receive suitable doctor and hospital options in Delhi NCR alongside a personalized proposed plan.',
  },
  {
    step: '04',
    title: 'Review and Approve',
    description:
      'Review the itemized quote, clear inclusions, and proposed arrangements before deciding to proceed.',
  },
  {
    step: '05',
    title: 'Coordinate Your Journey',
    description:
      'Once approved, our team coordinates appointments, stays, and transfers while keeping you updated.',
  },
];

/**
 * Clearly marked illustrative UI preview stages — not connected to live or real client records.
 */
export const SAMPLE_JOURNEY_STAGES: SampleJourneyStage[] = [
  {
    id: 'inquiry-received',
    stageLabel: 'Inquiry received',
    status: 'Completed',
    timestampLabel: 'Sample Step 1',
    headline: 'Initial medical & travel preferences logged',
    detail:
      'Planned dental consultation and 10-day stay preferences in South Delhi recorded for concierge review.',
    nextStep: 'Concierge outreach call scheduled within US evening hours.',
  },
  {
    id: 'concierge-contact',
    stageLabel: 'Concierge contact',
    status: 'Completed',
    timestampLabel: 'Sample Step 2',
    headline: 'Dedicated concierge assigned & call completed',
    detail:
      'Requirements clarified for one patient and one traveling companion, including hotel proximity and dietary preferences.',
    nextStep: 'Gathering availability and preliminary estimates from verified specialists.',
  },
  {
    id: 'doctor-options',
    stageLabel: 'Doctor options shared',
    status: 'Completed',
    timestampLabel: 'Sample Step 3',
    headline: 'Verified specialist profiles prepared for comparison',
    detail:
      'Up to three Delhi NCR specialist profiles, clinic locations, and preliminary consultation timelines shared for review.',
    nextStep: 'Preparing itemized agency coordination quote and travel itinerary.',
  },
  {
    id: 'quote-approval',
    stageLabel: 'Quote awaiting approval',
    status: 'Awaiting Review',
    timestampLabel: 'Sample Step 4',
    headline: 'Itemized care plan & fee summary ready',
    detail:
      'Transparent breakdown separating the Care & Back agency coordination fee from third-party clinical and travel estimates.',
    nextStep: 'Client reviews inclusions and authorizes the plan before payment.',
  },
  {
    id: 'arrangements-coordinated',
    stageLabel: 'Arrangements being coordinated',
    status: 'In Progress',
    timestampLabel: 'Sample Step 5',
    headline: 'Appointments, airport pickup & stay alignment',
    detail:
      'Initial consultation window confirmed subject to provider schedule, paired with hotel options near the clinic and airport transfer details.',
    nextStep: 'Final pre-departure travel checklist shared ahead of flight.',
  },
  {
    id: 'journey-updates',
    stageLabel: 'Journey updates',
    status: 'Scheduled',
    timestampLabel: 'Sample Step 6',
    headline: 'On-ground Delhi NCR & return follow-up milestones',
    detail:
      'Live milestone log covering arrival pickup, visit coordination, discharge paperwork organization, return airport transfer, and post-return follow-up.',
    nextStep: 'Post-return document packet organized for home records.',
  },
];
