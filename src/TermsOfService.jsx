import { ArrowLeftIcon } from '@heroicons/react/24/outline'

function TermsOfService({ onBack, isAuthenticated = false }) {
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
          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-blue-900 mb-3 sm:mb-4">Terms of Service</h1>
          <p className="text-xs sm:text-sm text-gray-500 mb-6 sm:mb-8">Last updated: March 13, 2026</p>

          <div className="prose prose-sm sm:prose max-w-none">
            <section className="mb-8">
              <h2 className="text-xl font-semibold text-gray-900 mb-3">1. Acceptance of Terms</h2>
              <p className="text-gray-700 leading-relaxed mb-3">
                By accessing and using Embraze ("the Service"), you accept and agree to be bound by these Terms of Service. 
                If you do not agree to these terms, please do not use our service.
              </p>
              <p className="text-gray-700 leading-relaxed">
                These terms apply to all users, including those who create alerts, respond to emergencies, or use the AI assistant.
              </p>
            </section>

            <section className="mb-8">
              <h2 className="text-xl font-semibold text-gray-900 mb-3">2. Description of Service</h2>
              <p className="text-gray-700 leading-relaxed mb-3">
                Embraze is a community-based emergency alert and response platform that provides:
              </p>
              <ul className="list-disc pl-6 text-gray-700 space-y-2 mb-3">
                <li><strong>Emergency Alerts:</strong> Create and broadcast four types of alerts (Road Accident, Emergency Rescue, Fire Alarm, Crime)</li>
                <li><strong>Real-Time Map:</strong> View active alerts and user locations on an interactive map</li>
                <li><strong>AI Assistant (Braze):</strong> Get emergency guidance and create alerts through natural conversation</li>
                <li><strong>Community Response:</strong> Connect with nearby users during emergencies</li>
                <li><strong>Reports:</strong> View community alert trends and metrics</li>
              </ul>
              <p className="text-gray-700 leading-relaxed">
                Embraze is a supplementary tool and does not replace official emergency services.
              </p>
            </section>

            <section className="mb-8">
              <h2 className="text-xl font-semibold text-gray-900 mb-3">3. Acceptable Use</h2>
              <p className="text-gray-700 leading-relaxed mb-3">
                You agree to use Embraze only for lawful purposes. You must NOT:
              </p>
              <ul className="list-disc pl-6 text-gray-700 space-y-2 mb-3">
                <li><strong>Send False Alerts:</strong> Create fake or misleading emergency alerts</li>
                <li><strong>Spam:</strong> Repeatedly create and resolve alerts to abuse the system</li>
                <li><strong>Harass:</strong> Use the platform to harass, threaten, or harm others</li>
                <li><strong>Impersonate:</strong> Pretend to be someone else or misrepresent your identity</li>
                <li><strong>Interfere:</strong> Attempt to disrupt or hack the service</li>
                <li><strong>Misuse AI:</strong> Use Braze AI assistant for non-emergency or inappropriate purposes</li>
              </ul>
              <p className="text-gray-700 leading-relaxed">
                Violation of these rules may result in immediate account termination and potential legal action.
              </p>
            </section>

            <section className="mb-8">
              <h2 className="text-xl font-semibold text-gray-900 mb-3">4. User Accounts and Authentication</h2>
              <p className="text-gray-700 leading-relaxed mb-3">
                <strong>Google Sign-In:</strong> Embraze uses Google Authentication. By signing in, you agree to:
              </p>
              <ul className="list-disc pl-6 text-gray-700 space-y-2 mb-3">
                <li>Provide accurate information from your Google account</li>
                <li>Maintain the security of your Google account</li>
                <li>Be responsible for all activities under your account</li>
                <li>Notify us immediately of any unauthorized access</li>
              </ul>
              <p className="text-gray-700 leading-relaxed mb-3">
                <strong>Profile Information:</strong>
              </p>
              <ul className="list-disc pl-6 text-gray-700 space-y-2">
                <li>Your name can be changed once every 7 days</li>
                <li>Your email is linked to your Google account and cannot be changed</li>
                <li>Phone numbers are optional but recommended for emergency contact</li>
                <li>You are responsible for keeping your contact information current</li>
              </ul>
            </section>

            <section className="mb-8">
              <h2 className="text-xl font-semibold text-gray-900 mb-3">5. Emergency Alerts</h2>
              <p className="text-gray-700 leading-relaxed mb-3">
                <strong>Creating Alerts:</strong>
              </p>
              <ul className="list-disc pl-6 text-gray-700 space-y-2 mb-3">
                <li>You can have only ONE active alert at a time</li>
                <li>Alerts must be genuine emergencies requiring community assistance</li>
                <li>Provide accurate location, phone number, and situation details</li>
                <li>Alerts are visible to all Embraze users with your name, location, and contact info</li>
              </ul>
              <p className="text-gray-700 leading-relaxed mb-3">
                <strong>Alert Lifecycle:</strong>
              </p>
              <ul className="list-disc pl-6 text-gray-700 space-y-2 mb-3">
                <li>Alerts auto-resolve after 2 hours if not manually resolved</li>
                <li>You must resolve your alert when the emergency is over</li>
                <li>Resolved alerts are retained for community statistics</li>
              </ul>
              <p className="text-gray-700 leading-relaxed">
                <strong>False Alerts:</strong> Creating false or fraudulent alerts is strictly prohibited and may result in account termination and legal consequences.
              </p>
            </section>

            <section className="mb-8">
              <h2 className="text-xl font-semibold text-gray-900 mb-3">6. Official Emergency Services</h2>
              <p className="text-gray-700 leading-relaxed mb-3">
                <strong>CRITICAL NOTICE:</strong> Embraze is a community-based alert system and should NOT replace official emergency services.
              </p>
              <p className="text-gray-700 leading-relaxed mb-3">
                <strong>For life-threatening emergencies, ALWAYS call official services FIRST:</strong>
              </p>
              <ul className="list-disc pl-6 text-gray-700 space-y-2 mb-3">
                <li>Philippines Emergency Hotline: 911</li>
                <li>Ambulance: 117</li>
                <li>Fire: 160</li>
                <li>Police: 166</li>
              </ul>
              <p className="text-gray-700 leading-relaxed">
                Use Embraze as a supplementary tool to alert your community and coordinate local assistance while waiting for official responders.
              </p>
            </section>

            <section className="mb-8">
              <h2 className="text-xl font-semibold text-gray-900 mb-3">7. AI Assistant (Braze)</h2>
              <p className="text-gray-700 leading-relaxed mb-3">
                Our AI assistant provides emergency guidance and can create alerts through conversation. You understand that:
              </p>
              <ul className="list-disc pl-6 text-gray-700 space-y-2 mb-3">
                <li>Braze is powered by Groq AI and may not always be 100% accurate</li>
                <li>AI-generated advice should not replace professional emergency guidance</li>
                <li>Conversations are processed by third-party AI services</li>
                <li>The AI can extract alert information from your messages to create alerts automatically</li>
                <li>You are responsible for verifying alert details before they are broadcast</li>
              </ul>
              <p className="text-gray-700 leading-relaxed">
                Braze supports English, Cebuano Bisaya, and Tagalog for accessibility.
              </p>
            </section>

            <section className="mb-8">
              <h2 className="text-xl font-semibold text-gray-900 mb-3">8. Location Data and Privacy</h2>
              <p className="text-gray-700 leading-relaxed mb-3">
                By using Embraze, you consent to:
              </p>
              <ul className="list-disc pl-6 text-gray-700 space-y-2 mb-3">
                <li>Automatic location detection when you log in</li>
                <li>Real-time location sharing when you create alerts</li>
                <li>Your location being visible to all users on the community map</li>
                <li>Location data being stored in Firebase Realtime Database</li>
              </ul>
              <p className="text-gray-700 leading-relaxed">
                See our Privacy Policy for detailed information about data collection and usage.
              </p>
            </section>

            <section className="mb-8">
              <h2 className="text-xl font-semibold text-gray-900 mb-3">9. Disclaimer of Warranties</h2>
              <p className="text-gray-700 leading-relaxed mb-3">
                Embraze is provided "AS IS" and "AS AVAILABLE" without warranties of any kind, either express or implied, including but not limited to:
              </p>
              <ul className="list-disc pl-6 text-gray-700 space-y-2 mb-3">
                <li>Accuracy or reliability of alert information</li>
                <li>Availability of the service at all times</li>
                <li>Timeliness of community responses</li>
                <li>Accuracy of AI assistant advice</li>
                <li>Accuracy of location data or maps</li>
              </ul>
              <p className="text-gray-700 leading-relaxed">
                We do not guarantee that the service will be uninterrupted, secure, or error-free.
              </p>
            </section>

            <section className="mb-8">
              <h2 className="text-xl font-semibold text-gray-900 mb-3">10. Limitation of Liability</h2>
              <p className="text-gray-700 leading-relaxed mb-3">
                To the maximum extent permitted by law, Embraze and its operators shall NOT be liable for:
              </p>
              <ul className="list-disc pl-6 text-gray-700 space-y-2 mb-3">
                <li>Any injuries, damages, or losses resulting from use of the service</li>
                <li>Delays or failures in emergency response</li>
                <li>Actions or inactions of community members responding to alerts</li>
                <li>Inaccurate or misleading information in alerts</li>
                <li>Technical failures, outages, or data loss</li>
                <li>Unauthorized access to your account or data</li>
              </ul>
              <p className="text-gray-700 leading-relaxed">
                You use Embraze at your own risk and are solely responsible for your safety decisions.
              </p>
            </section>

            <section className="mb-8">
              <h2 className="text-xl font-semibold text-gray-900 mb-3">11. User Responsibilities</h2>
              <p className="text-gray-700 leading-relaxed mb-3">
                As a user, you are responsible for:
              </p>
              <ul className="list-disc pl-6 text-gray-700 space-y-2">
                <li>Verifying the accuracy of your alerts before broadcasting</li>
                <li>Calling official emergency services (911) for serious emergencies</li>
                <li>Exercising caution when responding to others' alerts</li>
                <li>Respecting other users' privacy and safety</li>
                <li>Resolving your alerts promptly when emergencies are over</li>
                <li>Maintaining accurate contact information</li>
              </ul>
            </section>

            <section className="mb-8">
              <h2 className="text-xl font-semibold text-gray-900 mb-3">12. Termination</h2>
              <p className="text-gray-700 leading-relaxed mb-3">
                We reserve the right to suspend or terminate your account if:
              </p>
              <ul className="list-disc pl-6 text-gray-700 space-y-2 mb-3">
                <li>You violate these Terms of Service</li>
                <li>You create false or fraudulent alerts</li>
                <li>You abuse or harass other users</li>
                <li>You attempt to hack or disrupt the service</li>
              </ul>
              <p className="text-gray-700 leading-relaxed">
                You may terminate your account at any time by logging out and ceasing to use the service.
              </p>
            </section>

            <section className="mb-8">
              <h2 className="text-xl font-semibold text-gray-900 mb-3">13. Third-Party Services</h2>
              <p className="text-gray-700 leading-relaxed mb-3">
                Embraze integrates with third-party services:
              </p>
              <ul className="list-disc pl-6 text-gray-700 space-y-2 mb-3">
                <li><strong>Google Firebase:</strong> Authentication, database, and hosting</li>
                <li><strong>Google Maps:</strong> Map display and navigation</li>
                <li><strong>Groq AI:</strong> AI assistant functionality</li>
              </ul>
              <p className="text-gray-700 leading-relaxed">
                Your use of these services is subject to their respective terms and policies. We are not responsible for third-party service failures or changes.
              </p>
            </section>

            <section className="mb-8">
              <h2 className="text-xl font-semibold text-gray-900 mb-3">14. Changes to Terms</h2>
              <p className="text-gray-700 leading-relaxed">
                We reserve the right to modify these Terms of Service at any time. The "Last updated" date indicates when changes were made. Continued use of Embraze after changes constitutes acceptance of the updated terms.
              </p>
            </section>

            <section className="mb-8">
              <h2 className="text-xl font-semibold text-gray-900 mb-3">15. Governing Law</h2>
              <p className="text-gray-700 leading-relaxed">
                These Terms shall be governed by and construed in accordance with the laws of the Republic of the Philippines. Any disputes shall be resolved in the courts of Cebu, Philippines.
              </p>
            </section>

            <section className="mb-8">
              <h2 className="text-xl font-semibold text-gray-900 mb-3">16. Contact Us</h2>
              <p className="text-gray-700 leading-relaxed mb-3">
                If you have questions about these Terms of Service, please contact us:
              </p>
              <ul className="list-none text-gray-700 space-y-1">
                <li>Email: support@embraze.com</li>
                <li>Legal: legal@embraze.com</li>
              </ul>
            </section>
          </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default TermsOfService
