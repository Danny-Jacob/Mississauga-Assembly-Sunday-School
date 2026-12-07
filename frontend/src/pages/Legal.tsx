import { PageHead } from "../components/Elements";

export default function Legal({ page }: { page: "privacy" | "terms" }) {
  const privacy = page === "privacy";
  return (
    <>
      <PageHead label="Mississauga Assembly Sunday School" title={privacy ? "Privacy policy" : "Terms of use"} />
      <article className="wrap pad legal-copy">
        <p>Last updated: December 7, 2026</p>
        {privacy ? <>
          <h2>Information you share</h2>
          <p>A prayer request requires a message. Your name and email are optional. If you choose anonymous submission, the form discards those fields, but your message may still identify you or someone else. Questions require a question and category. Your name is optional. Please leave out addresses, sensitive details and information about other people unless you have permission to share it.</p>
          <h2>How we use and share it</h2>
          <p>Authorized administrators review prayer requests privately and may use an email address you provide to follow up. Questions go to administrators for review. An administrator may edit and publish a question, its category and an answer. Your submitted name is excluded, but the wording could identify someone, so do not include identifying details in your question. Contact us if a published question needs correction or removal.</p>
          <p>The website uses MongoDB Atlas to store records and uploaded media. Hosting, database and email providers may process information as needed to operate the service, and information may be processed where those providers operate. We may disclose information where required by law.</p>
          <h2>Consent and children</h2>
          <p>Before sending a request, please read the notice on the form and agree to the described use. You may contact us to withdraw consent, subject to legal requirements. If you are under 13, ask a parent or guardian to review and submit the form with you. Older children should ask a trusted adult for help when needed. Do not submit someone else’s personal details without their permission.</p>
          <h2>Cookies, logs and other services</h2>
          <p>Staff sign-in uses an essential session cookie. It expires on sign-out or after its configured duration. The service processes network information such as IP addresses for security and rate limiting. Hosting providers may keep technical logs. Challenge answers are checked without creating a learner account or saving a learner history.</p>
          <p>When you choose to load an embedded YouTube or Vimeo video, your browser connects to that provider. External links, including LinkedIn, lead to services with their own privacy practices.</p>
          <h2>Retention and your choices</h2>
          <p>Prayer requests and questions remain in the database until administrators remove them. Short-lived retry records and staff sessions expire automatically. Backups and service-provider logs may be retained separately. We use access controls and other safeguards appropriate to the service, but no online system can be guaranteed completely secure.</p>
          <p>To ask about access, correction, deletion, withdrawal of consent, retention or a privacy concern, email <a href="mailto:saugasundayschool@gmail.com">saugasundayschool@gmail.com</a>. We may need enough information to find the record and verify your request. Anonymous submissions may be difficult to identify. Legal obligations or backups may affect how a request is fulfilled.</p>
        </> : <>
          <h2>Using this website</h2>
          <p>These terms apply to your use of the Mississauga Assembly Sunday School website. Lessons, activities and other materials are offered for learning and general information. A parent or guardian should help children use the site and supervise their participation.</p>
          <h2>Requests and questions</h2>
          <p>Use the forms respectfully and share only information you are entitled to provide. Prayer requests are reviewed privately by authorized administrators. Questions may be edited and published with an answer after review. Do not use the forms to send unlawful, harmful or abusive content, or to impersonate someone. Do not submit sensitive information or identifying details about others without permission.</p>
          <p>The site is not monitored for emergencies. If someone is in immediate danger, contact local emergency services. Sending a request does not guarantee a response or a particular outcome.</p>
          <h2>Content and access</h2>
          <p>Respect the rights of the church and other content owners. Materials may include third-party content subject to its owner’s terms. Do not disrupt the service, attempt unauthorized access, or misuse staff accounts. Features and content may change or become unavailable. External services have their own terms and privacy practices.</p>
          <h2>Contact and changes</h2>
          <p>For questions about these terms or the site, email <a href="mailto:saugasundayschool@gmail.com">saugasundayschool@gmail.com</a>. We may update these terms as the site or its practices change. The date above identifies the latest version.</p>
        </>}
      </article>
    </>
  );
}
