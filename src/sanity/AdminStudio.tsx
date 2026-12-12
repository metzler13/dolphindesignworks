import { Studio } from 'sanity';
import config from '../../sanity.config';

/** The Sanity Studio admin portal. Rendered only in the browser (client:only="react"). */
export default function AdminStudio() {
  return <Studio config={config} />;
}
