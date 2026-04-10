export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-2xl px-6 py-12 text-glow-text">
      <h1 className="text-2xl font-bold mb-6">Privacy Policy</h1>
      <p className="text-sm text-glow-muted mb-4">Last updated: April 10, 2026</p>

      <h2 className="text-lg font-semibold mt-6 mb-2">What we collect</h2>
      <p className="text-sm mb-3">
        Glow Routine collects your email address and display name when you create an account.
        If you use Google sign-in, we receive your name and email from Google. We store your
        skincare routine items, daily check-ins, streak data, and optional selfie photos.
      </p>

      <h2 className="text-lg font-semibold mt-6 mb-2">How we use your data</h2>
      <p className="text-sm mb-3">
        Your data is used solely to provide the Glow Routine tracking experience. We do not
        sell, share, or monetize your personal data. Your routine and progress data is private
        to your account.
      </p>

      <h2 className="text-lg font-semibold mt-6 mb-2">Data storage</h2>
      <p className="text-sm mb-3">
        Data is stored securely in Supabase (PostgreSQL) with row-level security. Selfie photos
        are stored in encrypted cloud storage accessible only to your account.
      </p>

      <h2 className="text-lg font-semibold mt-6 mb-2">Data deletion</h2>
      <p className="text-sm mb-3">
        You can delete your account and all associated data at any time from the Profile page.
      </p>

      <h2 className="text-lg font-semibold mt-6 mb-2">Contact</h2>
      <p className="text-sm mb-3">
        Questions? Email mathiasafandif@gmail.com.
      </p>
    </div>
  );
}
