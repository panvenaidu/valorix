import type { Metadata } from 'next';
import Link from 'next/link';
import { CatalogFrame } from '@/components/catalog/CatalogFrame';
import { ContactLine, LegalPage, type LegalSection } from '@/components/legal/LegalPage';

export const metadata: Metadata = {
  title: 'Privacy policy',
  description: 'What Valorix collects, why, how long it is kept, who it is shared with, and how to delete it.',
  alternates: { canonical: '/privacy' },
};

const SECTIONS: LegalSection[] = [
  {
    id: 'collect',
    title: 'What we collect',
    body: (
      <>
        <ul>
          <li><strong>Account:</strong> your email address, a player name you choose, and your password. The password is stored hashed by our sign-in provider, and we can never see it.</li>
          <li><strong>Profile:</strong> your main agent and rank, if you add them.</li>
          <li><strong>Match log:</strong> the matches you save, with map, agent, score, kills, deaths, assists and date.</li>
          <li><strong>Lineups:</strong> the clips, photos, names, notes, maps and folders you save, and the player name shown on lineups you share.</li>
          <li><strong>Reports:</strong> which shared lineups you reported, so each player can report a lineup only once.</li>
          <li><strong>Technical logs:</strong> our hosting providers record basic request details, like IP address, browser type and time, to keep the site running and secure.</li>
        </ul>
        <p>
          When you use <strong>Fill from a screenshot</strong> in the match log, the screenshot is read on your own device. It is never uploaded to us.
        </p>
      </>
    ),
  },
  {
    id: 'use',
    title: 'How we use it',
    body: (
      <>
        <ul>
          <li>To sign you in and keep you signed in.</li>
          <li>To save and show your lineups, match log and profile on any device you sign in on.</li>
          <li>To show lineups you choose to share on the Global tab.</li>
          <li>To hide shared lineups that several players report, and to stop abuse.</li>
          <li>With your permission only, to count visits and clicks so we can improve the site.</li>
        </ul>
      </>
    ),
  },
  {
    id: 'sharing',
    title: 'Who can see your data',
    body: (
      <>
        <p>
          Your profile, match log and private lineups are visible only to you. A lineup you switch to <strong>Share to Global</strong> can be seen by anyone, along with the player name on it. You can make it private again at any time.
        </p>
        <p>We use these services to run Valorix. They process data for us and may not use it for their own purposes:</p>
        <ul>
          <li><strong>Supabase:</strong> sign-in, database and file storage, hosted in Singapore.</li>
          <li><strong>Vercel:</strong> website hosting, with servers around the world, including the United States.</li>
          <li><strong>Google Analytics:</strong> visit statistics, only if you allow analytics cookies.</li>
        </ul>
        <p>
          Game information and pictures, like agents, maps and weapons, load from a public VALORANT data service, and the free text reader behind Fill from a screenshot loads from the jsDelivr network. Both see a normal web request from your browser, never your account details or screenshots. We share data with authorities only when the law requires it.
        </p>
      </>
    ),
  },
  {
    id: 'cookies',
    title: 'Cookies and storage',
    body: (
      <>
        <ul>
          <li><strong>Needed to work:</strong> your browser stores your sign-in session, your cookie choice and whether you have seen the welcome page in local storage, and an offline page for the home screen app. These are always on, because the site needs them.</li>
          <li>
            <strong>Analytics, only with your yes:</strong> Google Analytics sets cookies named <code>_ga</code> and <code>_ga_*</code> that last up to 2 years. They are never set unless you choose Allow analytics. You can change your choice any time with Cookie settings at the bottom of every page.
          </li>
        </ul>
      </>
    ),
  },
  {
    id: 'retention',
    title: 'How long we keep it',
    body: (
      <>
        <p>
          We keep your account data until you delete it. When you delete your account, your profile, matches, lineups, uploaded files and reports are deleted straight away. Hosting logs are kept for a short time by our providers and then removed automatically.
        </p>
      </>
    ),
  },
  {
    id: 'rights',
    title: 'Your choices and rights',
    body: (
      <>
        <ul>
          <li><strong>See and change:</strong> edit your profile, matches and lineups on the site.</li>
          <li><strong>Delete:</strong> use <Link href="/account">Delete account</Link> on the Account page to erase everything.</li>
          <li><strong>Analytics:</strong> say no, or change your mind, with Cookie settings.</li>
        </ul>
        <p>
          Depending on where you live, for example in the EU, UK or India, you may also have the right to a copy of your data, to object to how it is used, and to complain to your local data protection authority.
        </p>
      </>
    ),
  },
  {
    id: 'children',
    title: 'Children',
    body: (
      <>
        <p>Valorix is not meant for anyone under 13. If you are under the age needed to agree to this policy where you live, ask a parent or guardian first.</p>
      </>
    ),
  },
  {
    id: 'contact',
    title: 'Changes and contact',
    body: (
      <>
        <p>If we change this policy, we will update the date at the top of this page.</p>
        <ContactLine />
      </>
    ),
  },
];

export default function PrivacyPage() {
  return (
    <CatalogFrame>
      <LegalPage
        title="Privacy policy"
        intro="Valorix is a free VALORANT fan site. We collect only what we need to run your account, your lineups and your match log. We never sell your data."
        sections={SECTIONS}
      />
    </CatalogFrame>
  );
}
