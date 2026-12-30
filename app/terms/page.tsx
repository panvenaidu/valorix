import type { Metadata } from 'next';
import Link from 'next/link';
import { CatalogFrame } from '@/components/catalog/CatalogFrame';
import { ContactLine, LegalPage, type LegalSection } from '@/components/legal/LegalPage';

export const metadata: Metadata = {
  title: 'Terms of service',
  description: 'The rules for using Valorix, sharing lineups and keeping your account.',
  alternates: { canonical: '/terms' },
};

const SECTIONS: LegalSection[] = [
  {
    id: 'eligibility',
    title: 'Who can use Valorix',
    body: (
      <>
        <p>
          You must be at least 13, and old enough to agree to these terms where you live. Valorix is a free fan project and an early version, so features may change, pause or stop.
        </p>
      </>
    ),
  },
  {
    id: 'your-account',
    title: 'Your account',
    body: (
      <>
        <ul>
          <li>Use a real email address and keep your password to yourself.</li>
          <li>You are responsible for what happens on your account.</li>
          <li>You can delete your account at any time from the <Link href="/account">Account</Link> page.</li>
        </ul>
      </>
    ),
  },
  {
    id: 'content',
    title: 'Your lineups and content',
    body: (
      <>
        <p>
          You own the clips, photos and text you upload. To run the site, you give Valorix permission to store them, make smaller copies, and show them to you. If you switch on <strong>Share to Global</strong>, you also let us show that lineup to everyone until you make it private or delete it.
        </p>
        <p>Only upload content you made or have the right to share. Do not upload:</p>
        <ul>
          <li>Cheats, hacks, exploits or anything that breaks Riot&apos;s rules.</li>
          <li>Hate, harassment, threats, sexual content or graphic violence.</li>
          <li>Other people&apos;s personal details, or anything illegal.</li>
          <li>Spam, ads or misleading content.</li>
        </ul>
      </>
    ),
  },
  {
    id: 'reports',
    title: 'Reports and removal',
    body: (
      <>
        <p>
          Signed-in players can report a shared lineup. A lineup reported by 3 different players is hidden from Global automatically and can&apos;t be shared again. We may also remove content or close accounts that break these terms.
        </p>
      </>
    ),
  },
  {
    id: 'fair-use',
    title: 'Fair use of the site',
    body: (
      <>
        <p>
          Do not try to break, overload or get around the site&apos;s security, read other players&apos; private data, or copy the site in bulk with bots.
        </p>
      </>
    ),
  },
  {
    id: 'riot-games',
    title: 'Riot Games',
    body: (
      <>
        <p>
          Valorix isn&apos;t endorsed by Riot Games and doesn&apos;t reflect the views or opinions of Riot Games or anyone officially involved in producing or managing Riot Games properties. Riot Games, and all associated properties are trademarks or registered trademarks of Riot Games, Inc. Game art and names belong to Riot Games.
        </p>
      </>
    ),
  },
  {
    id: 'guarantees',
    title: 'No guarantees',
    body: (
      <>
        <p>
          Valorix is provided as is. We work to keep it accurate and online, but we can&apos;t promise it will always be available, error-free, or that a lineup will work in your game. Back up anything important.
        </p>
        <p>
          As far as the law allows, Valorix and its makers are not responsible for indirect losses, lost data or lost game progress from using the site. Nothing here limits rights you have under consumer laws that can&apos;t be changed by contract.
        </p>
      </>
    ),
  },
  {
    id: 'changes',
    title: 'Changes, law and contact',
    body: (
      <>
        <p>
          We may update these terms. If we make a big change, we will update the date at the top of this page, and using Valorix after that means you accept the new terms. These terms are governed by the laws of India.
        </p>
        <p>
          How we handle your data is explained in the <Link href="/privacy">privacy policy</Link>.
        </p>
        <ContactLine />
      </>
    ),
  },
];

export default function TermsPage() {
  return (
    <CatalogFrame>
      <LegalPage
        title="Terms of service"
        intro="By using Valorix or creating an account, you agree to these terms. Please read them, they are short."
        sections={SECTIONS}
      />
    </CatalogFrame>
  );
}
