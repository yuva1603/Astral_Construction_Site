import Page, { PageHead } from '../Components/ui/Page';
import EnquiryForm from '../Components/ui/EnquiryForm';

export const Contact = () => (
  <Page title="Contact" description="Send an enquiry to Nilaveen Estates, a fictional portfolio demo.">
    <PageHead title="Tell us what you are looking for"><p>Write to us about a home, an office or a plot. The form works, but the company is fictional, so nobody will call you.</p></PageHead>
    <section className="band">
      <div className="wrap grid gap-14 lg:grid-cols-[1.4fr_1fr]">
        <EnquiryForm />
        <dl className="grid gap-6 content-start lg:border-l lg:border-line lg:pl-12 text-lg">
          <div><dt className="text-mute">Email</dt><dd className="display d-md">hello@nilaveen.example</dd></div>
          <div><dt className="text-mute">Area</dt><dd className="display d-md">East Coast Road, Chennai</dd></div>
          <div><dt className="text-mute">Hours</dt><dd className="display d-md">9:30 to 18:30, Monday to Saturday</dd></div>
        </dl>
      </div>
    </section>
    <iframe title="Map of the East Coast Road near Kanathur, Chennai" loading="lazy" className="block w-full h-[26rem] border-0"
      src="https://www.openstreetmap.org/export/embed.html?bbox=80.21%2C12.83%2C80.27%2C12.89&layer=mapnik" />
  </Page>
);

export default Contact;
