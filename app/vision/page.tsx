export const metadata = {
  title: 'Vision - Valorix',
  description: 'The complete vision of Valorix.',
};

export default function VisionPage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center px-6 overflow-hidden">
      {/* Ambient glow effect (matching homepage) */}
      <div
        className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2"
        aria-hidden="true"
      >
        <div className="bg-brand/5 h-[500px] w-[500px] rounded-full blur-[120px]" />
      </div>

      {/* Blank canvas ready for future design */}
    </main>
  );
}
