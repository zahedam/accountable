import { Link } from "react-router-dom";

export default function NotFound() {
  return (
    <div className="panel empty-state">
      <p>That page doesn't exist.</p>
      <Link className="button" to="/">
        Go to the dashboard
      </Link>
    </div>
  );
}
