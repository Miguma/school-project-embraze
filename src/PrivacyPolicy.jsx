import { ArrowLeftIcon } from '@heroicons/react/24/outline'

function PrivacyPolicy({ onBack, isAuthenticated = false }) {
  return (
    <div className="h-screen flex flex-col overflow-hidden relative bg-gradient-to-br from-blue-50 via-white to-blue-50">
      {/* Subtle blue radial overlays */}
      <div className="absolute inset-0 pointer-events-none" style={{ background: 'radial-gradient(circle at 15% 50%, rgba(59,130,246,0.08) 0%, transparent 60%), radial-gradient(circle at 85% 20%, rgba(37,99,235,0.06) 0%, transparent 60%)' }} />
      {/* Header */}
      <div className="border-b border-black/10 flex-shrink-0 relative z-10">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-3 sm:py-4">
          <div
            onClick={onBack}
            className="flex items-center gap-2 text-gray-700 hover:text-gray-900 hover:bg-black/5 transition-colors cursor-pointer w-fit px-3 py-2 rounded-lg -ml-3 min-h-[44px]"
          >
            <ArrowLeftIcon className="w-5 h-5 flex-shrink-0" />
            <span className="text-sm font-medium">{isAuthenticated ? 'Back to App' : 'Back to Sign In'}</span>
          </div>
        </div>
      </div>

      {/* Content - Scrollable */}
      <div className="flex-1 overflow-y-auto relative z-10">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-6 sm:py-12 pb-16">
          <div className="bg-white/80 backdrop-blur-sm rounded-2xl px-4 sm:px-10 py-6 sm:py-8 shadow-sm">
          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-blue-900 mb-3 sm:mb-4">Privacy Policy</h1>
          <p className="text-xs sm:text-sm text-gray-500 mb-6 sm:mb-8">Last updated: March 13, 2026</p>

          <div className="prose prose-sm sm:prose max-w-none">
            <section className="mb-8">
              <h2 className="text-xl font-semibold text-gray-900 mb-3">1. Information We Collect</h2>
              <p className="text-gray-700 leading-relaxed mb-3">
                We collect information that you provide directly to us, including:
              </p>
              <ul className="list-disc pl-6 text-gray-700 space-y-2">
                <li><strong>Account Information:</strong> Name, email address, and profile photo from your Google account</li>
                <li><strong>Contact Information:</strong> Phone number (optional, for emergency responders)</li>
                <li><strong>Location Data:</strong> Real-time GPS coordinates when you create alerts or use location features</li>
                <li><strong>Alert Information:</strong> Emergency type (Road Accident, Emergency Rescue, Fire Alarm, Crime), additional notes, and photos</li>
                <li><strong>AI Chat Data:</strong> Conversations with Braze AI assistant for emergency guidance</li>
                <li><strong>Usage Data:</strong> Alert history, resolved alerts, and interaction with the platform</li>
              </ul>
            </section>

            <section className="mb-8">
              <h2 className="text-xl font-semibold text-gray-900 mb-3">2. How We Use Your Information</h2>
              <p className="text-gray-700 leading-relaxed mb-3">
                We use the information we collect to:
              </p>
              <ul className="list-disc pl-6 text-gray-700 space-y-2">
                <li><strong>Emergency Response:</strong> Display your alerts on the community map with location markers</li>
                <li><strong>Communication:</strong> Enable responders to contact you via phone during emergencies</li>
                <li><strong>AI Assistance:</strong> Provide personalized emergency guidance through Braze AI assistant</li>
                <li><strong>Community Safety:</strong> Share alert information with nearby users to coordinate responses</li>
                <li><strong>Reports:</strong> Generate anonymized community reports and alert trends</li>
                <li><strong>Service Improvement:</strong> Analyze usage patterns to enhance platform features</li>
                <li><strong>Notifications:</strong> Send real-time alerts about nearby emergencies</li>
                <li><strong>Authentication:</strong> Verify your identity through Google Sign-In</li>
              </ul>
            </section>

            <section className="mb-8">
              <h2 className="text-xl font-semibold text-gray-900 mb-3">3. Information Sharing and Visibility</h2>
              <p className="text-gray-700 leading-relaxed mb-3">
                <strong>Public Information:</strong> When you create an emergency alert, the following information is visible to all Embraze users:
              </p>
              <ul className="list-disc pl-6 text-gray-700 space-y-2 mb-3">
                <li>Your name (from Google account)</li>
                <li><strong>Alert type (Road Accident, Emergency Rescue, Fire Alarm, or Crime)</strong></li>
                <li>Location coordinates and city</li>
                <li>Phone number (for responders to contact you)</li>
                <li>Additional notes and photos you provide</li>
                <li>Alert timestamp and status</li>
              </ul>
              <p className="text-gray-700 leading-relaxed mb-3">
                <strong>Third-Party Services:</strong> We use the following services:
              </p>
              <ul className="list-disc pl-6 text-gray-700 space-y-2 mb-3">
                <li><strong>Google Firebase:</strong> For authentication, real-time database, and hosting</li>
                <li><strong>Google Maps:</strong> For displaying locations and navigation</li>
                <li><strong>Groq AI:</strong> For powering Braze AI assistant conversations</li>
              </ul>
              <p className="text-gray-700 leading-relaxed">
                We do not sell your personal information to third parties. Information is shared only to facilitate emergency response within the community.
              </p>
            </section>

            <section className="mb-8">
              <h2 className="text-xl font-semibold text-gray-900 mb-3">4. Location Data</h2>
              <p className="text-gray-700 leading-relaxed mb-3">
                <strong>Collection:</strong> We collect your precise GPS location in the following scenarios:
              </p>
              <ul className="list-disc pl-6 text-gray-700 space-y-2 mb-3">
                <li>When you first log in (automatic location detection)</li>
                <li>When you create an emergency alert (manual or AI-assisted)</li>
                <li>When you use the "Find My Location" feature</li>
                <li>Continuously while you have an active alert (for real-time tracking)</li>
              </ul>
              <p className="text-gray-700 leading-relaxed mb-3">
                <strong>Visibility:</strong> Your location is displayed as:
              </p>
              <ul className="list-disc pl-6 text-gray-700 space-y-2 mb-3">
                <li>A blue pin marker when you have no active alert</li>
                <li>A colored alert marker (blue/red/orange) when you have an active alert</li>
                <li>City name in your profile and alert cards</li>
              </ul>
              <p className="text-gray-700 leading-relaxed">
                <strong>Control:</strong> You can control location permissions through your browser settings. Denying location access will limit your ability to create alerts and use navigation features.
              </p>
            </section>

            <section className="mb-8">
              <h2 className="text-xl font-semibold text-gray-900 mb-3">5. AI Assistant (Braze)</h2>
              <p className="text-gray-700 leading-relaxed mb-3">
                Our AI assistant, Braze, is powered by Groq AI and provides:
              </p>
              <ul className="list-disc pl-6 text-gray-700 space-y-2 mb-3">
                <li>Emergency guidance and safety tips</li>
                <li>Conversational alert creation (extracts emergency details from chat)</li>
                <li>Multilingual support (English, Cebuano Bisaya, Tagalog)</li>
                <li>Access to community statistics and alert information</li>
              </ul>
              <p className="text-gray-700 leading-relaxed">
                Your conversations with Braze are processed by Groq AI's servers. We do not store full conversation histories permanently, but alert information extracted from conversations is saved to create emergency alerts.
              </p>
            </section>

            <section className="mb-8">
              <h2 className="text-xl font-semibold text-gray-900 mb-3">6. Data Security</h2>
              <p className="text-gray-700 leading-relaxed mb-3">
                We implement security measures including:
              </p>
              <ul className="list-disc pl-6 text-gray-700 space-y-2 mb-3">
                <li>Google Firebase Authentication for secure sign-in</li>
                <li>Firebase Realtime Database with security rules</li>
                <li>HTTPS encryption for all data transmission</li>
                <li>Regular security updates and monitoring</li>
              </ul>
              <p className="text-gray-700 leading-relaxed">
                However, no method of transmission over the internet is 100% secure. While we strive to protect your information, we cannot guarantee absolute security.
              </p>
            </section>

            <section className="mb-8">
              <h2 className="text-xl font-semibold text-gray-900 mb-3">7. Data Retention</h2>
              <p className="text-gray-700 leading-relaxed mb-3">
                We retain your information as follows:
              </p>
              <ul className="list-disc pl-6 text-gray-700 space-y-2 mb-3">
                <li><strong>Active Alerts:</strong> Stored until you resolve them or 2 hours pass (auto-resolve)</li>
                <li><strong>Resolved Alerts:</strong> Retained indefinitely for community statistics and safety records</li>
                <li><strong>Account Data:</strong> Retained while your account is active</li>
                <li><strong>Location History:</strong> Only current location is stored; historical locations are not tracked</li>
              </ul>
              <p className="text-gray-700 leading-relaxed">
                When you delete your account, your personal information is removed, but anonymized alert statistics may be retained for community safety analysis.
              </p>
            </section>

            <section className="mb-8">
              <h2 className="text-xl font-semibold text-gray-900 mb-3">8. Your Rights and Controls</h2>
              <p className="text-gray-700 leading-relaxed mb-3">
                You have the right to:
              </p>
              <ul className="list-disc pl-6 text-gray-700 space-y-2 mb-3">
                <li><strong>Access:</strong> View your profile information and alert history</li>
                <li><strong>Update:</strong> Edit your name (once per 7 days) and phone number anytime</li>
                <li><strong>Delete:</strong> Resolve your active alerts to remove them from the map</li>
                <li><strong>Control Location:</strong> Manage location permissions through browser settings</li>
                <li><strong>Logout:</strong> Sign out anytime to stop location tracking</li>
              </ul>
              <p className="text-gray-700 leading-relaxed">
                Note: Your name and email are linked to your Google account and cannot be changed within Embraze.
              </p>
            </section>

            <section className="mb-8">
              <h2 className="text-xl font-semibold text-gray-900 mb-3">9. Children's Privacy</h2>
              <p className="text-gray-700 leading-relaxed">
                Embraze is not intended for children under 13 years of age. We do not knowingly collect personal information from children under 13. If you believe we have collected information from a child under 13, please contact us immediately.
              </p>
            </section>

            <section className="mb-8">
              <h2 className="text-xl font-semibold text-gray-900 mb-3">10. International Users</h2>
              <p className="text-gray-700 leading-relaxed">
                Embraze is primarily designed for users in the Philippines (Cebu Province). Your data is stored on Firebase servers which may be located in various regions. By using Embraze, you consent to the transfer of your information to these locations.
              </p>
            </section>

            <section className="mb-8">
              <h2 className="text-xl font-semibold text-gray-900 mb-3">11. Changes to Privacy Policy</h2>
              <p className="text-gray-700 leading-relaxed">
                We may update this Privacy Policy from time to time. The "Last updated" date at the top indicates when changes were made. Continued use of Embraze after changes constitutes acceptance of the updated policy.
              </p>
            </section>

            <section className="mb-8">
              <h2 className="text-xl font-semibold text-gray-900 mb-3">12. Contact Us</h2>
              <p className="text-gray-700 leading-relaxed mb-3">
                If you have questions about this Privacy Policy or your data, please contact us:
              </p>
              <ul className="list-none text-gray-700 space-y-1">
                <li>Email: privacy@embraze.com</li>
                <li>Support: support@embraze.com</li>
              </ul>
            </section>
          </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default PrivacyPolicy
