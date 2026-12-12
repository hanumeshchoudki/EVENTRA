import { Link } from "react-router-dom";
import { EmptyState } from "../components/StateViews";

export default function NotFound() {
  return (
    <div className="px-4 py-20">
      <EmptyState title="Page not found" message="The page you're looking for doesn't exist or has moved."
                  action={<Link to="/" className="btn-primary">Back to home</Link>} />
    </div>
  );
}
