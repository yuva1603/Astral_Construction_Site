import { Link } from 'react-router-dom';
import Page, { PageHead } from '../Components/ui/Page';

export const NotFound = () => (
  <Page title="Page not found" description="This page does not exist." className="bg-ink">
    <PageHead title="This page does not exist"><p className="mb-6">The address may be mistyped, or the page has moved.</p><Link to="/" className="btn">Go to the home page</Link></PageHead>
  </Page>
);

export default NotFound;
