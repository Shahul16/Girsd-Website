import type { Metadata } from "next";
import LegalPage from "@/components/LegalPage";

export const metadata: Metadata = {
  title: "Terms & Conditions",
  description: "Terms and conditions for the use of globalrsd.co.uk and GIRSD's events, courses, memberships and awards.",
  alternates: { canonical: "/legal/terms" },
};

export default function TermsPage() {
  return (
    <LegalPage title="Terms & Conditions" updated="2 December 2026">
      <h2>1. Who we are</h2>
      <p>
        The website globalrsd.co.uk (the &ldquo;Site&rdquo;) is operated by Q
        Tech Private Ltd, a company registered in England and Wales under
        company number 15754767. The company trades as the Global Innovation for
        Research &amp; Skills Development (&ldquo;GIRSD&rdquo;). In these terms,
        &ldquo;we&rdquo;, &ldquo;us&rdquo; and &ldquo;our&rdquo; refer to Q Tech
        Private Ltd. Our registered office is 23 Kinnaird Avenue, Bromley BR1
        4HG, England. You can contact us at info@globalrsd.co.uk.
      </p>

      <h2>2. Acceptance of these terms</h2>
      <p>
        By using the Site, creating an account, purchasing a membership,
        booking an event ticket or enrolling on a course, you agree to these
        Terms &amp; Conditions. If you do not agree, do not use the Site. Our
        separate privacy, data protection, and refund policies also apply and
        form part of these terms.
      </p>

      <h2>3. Accounts and registration</h2>
      <p>
        Provide accurate and current information when creating an account,
        and keep your login details confidential. You are responsible for all
        activity carried out through your account. We may suspend or close
        accounts that breach these terms, where false information has been
        provided, or that are used in a way that harms GIRSD, its members, or
        other users.
      </p>

      <h2>4. Events and tickets</h2>
      <p>
        Event tickets belong to the named delegate and may not be resold. Each
        event page describes its ticket categories, prices, and inclusions.
        Where reasonably necessary, we may change an event programme,
        speakers, or venue. If we make a material change or cancel an event,
        the remedies in our Refund &amp; Cancellation Policy apply. Delegates
        are responsible for their own travel and, unless expressly stated,
        accommodation and visas. We can issue registered delegates with
        letters to support visa applications, but cannot guarantee the
        outcome. Visa refusals are addressed in our Refund &amp; Cancellation
        Policy.
      </p>

      <h2>5. Courses and enrolment</h2>
      <p>
        To enrol on a course, you need a registered account and must pay the
        applicable fee. Course access is personal and cannot be transferred.
        You will receive certification only if you meet the assessment
        criteria published on the course page. We may update course content
        to keep it current. If we withdraw a course before you complete it, we
        will offer affected learners a transfer or a pro-rata refund.
      </p>

      <h2>6. Membership</h2>
      <p>
        Membership is an annual subscription. The membership page shows the
        price for each tier. Benefits, including the 10% conference ticket
        discount and 5% course discount, are available only while your
        membership is active and do not apply retrospectively. Membership
        renews automatically each year unless you cancel before the renewal
        date. A cancellation takes effect at the end of the current membership
        year. We may ask student members to provide evidence of current
        enrolment.
      </p>

      <h2>7. Awards</h2>
      <p>
        There is no charge to nominate someone for an award. An independent
        judging panel assesses nominations against the published criteria,
        and its decisions are final. Nominees consent to the reasonable use
        of their name, likeness, and citation in connection with the awards
        programme.
      </p>

      <h2>8. Payments</h2>
      <p>
        Our payment provider, Stripe, processes payments. Prices are in
        pounds sterling. By paying, you confirm that you are authorised to use
        the payment method provided. We may correct pricing errors. If an
        error is material, you can choose to pay the correct price or receive
        a full refund.
      </p>

      <h2>9. Intellectual property</h2>
      <p>
        The Site and its content, including the GIRSD name, crest, course
        materials, and event proceedings, are protected by intellectual
        property rights that we own or license. Authors who present at our
        events retain copyright in their work and grant GIRSD a non-exclusive
        licence to publish accepted contributions in conference proceedings.
        You may not copy, distribute, or commercially exploit Site content
        without our written permission.
      </p>

      <h2>10. Acceptable use</h2>
      <p>
        Do not misuse the Site, attempt to access it without authorisation,
        upload malicious code, collect data about other users, or use the Site
        in breach of applicable law. Use community spaces respectfully. We
        may remove content and restrict access at our discretion.
      </p>

      <h2>11. Liability</h2>
      <p>
        Nothing in these terms limits our liability for death or personal
        injury caused by negligence, for fraud, or for any other liability
        that cannot be limited under English law. Subject to this, our total
        liability arising from a purchase is limited to the amount you paid
        for the relevant ticket, course, or membership. We are not liable for
        indirect or consequential loss, loss of profit, or loss of
        opportunity. The Site is provided &ldquo;as is&rdquo;, and we do not
        guarantee that it will always be available.
      </p>

      <h2>12. Consumer rights</h2>
      <p>
        If you are a consumer in the United Kingdom, you have statutory rights
        under the Consumer Rights Act 2015 and the Consumer Contracts
        Regulations 2013. These include any cooling-off rights described in
        our Refund &amp; Cancellation Policy. Nothing in these terms affects
        your statutory rights.
      </p>

      <h2>13. Changes to these terms</h2>
      <p>
        We may update these terms from time to time. The terms in force when
        you make a purchase apply to that purchase. We will notify you of
        material changes on the Site or by email.
      </p>

      <h2>14. Governing law</h2>
      <p>
        These terms are governed by the laws of England and Wales. The courts
        of England and Wales have exclusive jurisdiction, except that
        consumers who live elsewhere in the UK may bring proceedings in the
        courts of their home nation.
      </p>
    </LegalPage>
  );
}
